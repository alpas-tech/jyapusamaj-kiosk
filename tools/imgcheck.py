"""Image quality inspection, duplicate detection and WebP derivatives for every registered photo (directive 3, §6).
  tools/.venv/bin/python -I tools/imgcheck.py
Reads build/photos.json (written by `photos:register`). For each photo it records, in build/image-checks.json:
  sha256 + bytes of every file; 64-bit difference hash (dHash) of the large file for near-duplicate detection;
  sharpness (variance of the Laplacian on a 1024-px greyscale copy); mean luminance and clipped-pixel shares;
  source resolution class. Nothing here alters the photograph: it is measured, never "enhanced" or upscaled.
WebP: <slug>-{master,large,small}.webp are encoded from the existing JPEG derivatives (same pixels, same size,
quality 80) and served through <picture> with the JPEG as fallback. The film renderer keeps reading the JPEG master.
Cached by the large file's sha256, so a re-run only touches new or changed photos."""
import hashlib, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
import cv2

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
photos = json.loads((ROOT / "build/photos.json").read_text())["photos"]
out_f = ROOT / "build/image-checks.json"
prev = json.loads(out_f.read_text()) if out_f.exists() else {}

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def dhash(img):
    g = img.convert("L").resize((9, 8), Image.LANCZOS)
    a = np.asarray(g, dtype=np.int16)
    bits = (a[:, 1:] > a[:, :-1]).flatten()
    return "%016x" % int("".join("1" if b else "0" for b in bits), 2)

res, n = {}, 0
for pid, r in photos.items():
    large = PUB / r["files"]["large"]
    h = sha(large)
    c = prev.get(pid)
    webp = {k: r["files"][k].replace(f"-{k}.jpg", f"-{k}.webp") for k in ("master", "large", "small")}
    if c and c.get("sha256Large") == h and all(f"{k}Webp" in c["files"] for k in webp) and all((PUB / w).exists() for w in webp.values()):
        res[pid] = c; continue
    img = Image.open(large); img.load()
    g = cv2.cvtColor(np.asarray(img.convert("RGB")), cv2.COLOR_RGB2GRAY)
    s = 1024 / max(g.shape); g1 = cv2.resize(g, (round(g.shape[1] * s), round(g.shape[0] * s)), interpolation=cv2.INTER_AREA) if s < 1 else g
    for k, w in webp.items():
        src = Image.open(PUB / r["files"][k]); src.load()
        src.convert("RGB").save(PUB / w, "WEBP", quality=80, method=6)
    res[pid] = {
        "sha256Large": h,
        "files": {k: {"path": v, "bytes": (PUB / v).stat().st_size, "sha256": sha(PUB / v)} for k, v in {**r["files"], **{f"{k}Webp": w for k, w in webp.items()}}.items()},
        "dhash": dhash(img),
        "sharpness": round(float(cv2.Laplacian(g1, cv2.CV_64F).var()), 1),
        "meanLuma": round(float(g1.mean()), 1),
        "clippedDark": round(float((g1 <= 3).mean()), 4), "clippedLight": round(float((g1 >= 252).mean()), 4),
        "width": img.width, "height": img.height,
    }
    n += 1
    if n % 50 == 0: print("checked", n, flush=True)
out_f.write_text(json.dumps(res, indent=1))
print(f"DONE imgcheck: {len(res)} photos ({n} newly inspected)")
