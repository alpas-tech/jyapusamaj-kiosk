"""Depth maps for "living photography" parallax (W6).

  python tools/depth.py            # every curated photo lacking an up-to-date depth map

Model: depth-anything/Depth-Anything-V2-Small-hf (Apache-2.0), run locally. For each
public/media/photos/<entity>/<slug>-large.jpg it writes <slug>-depth.png: 8-bit grayscale, near = white, 1024 px on
the long side, lightly blurred so parallax edges do not tear. The photograph itself is never altered. The app and the
video renderer label any parallax-animated photo "animated photograph (depth parallax)".
"""
import sys, json, hashlib
from pathlib import Path
import numpy as np, torch
from PIL import Image, ImageFilter
from transformers import pipeline

ROOT = Path(__file__).resolve().parents[1]
PHOTOS = ROOT / "public/media/photos"
dev = "mps" if torch.backends.mps.is_available() else "cpu"
pipe = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=dev)
n = 0
for src in sorted(PHOTOS.glob("*/*-large.jpg")):
    out = src.with_name(src.name.replace("-large.jpg", "-depth.png"))
    if out.exists() and out.stat().st_mtime >= src.stat().st_mtime: continue
    img = Image.open(src).convert("RGB")
    d = np.asarray(pipe(img)["predicted_depth"].squeeze().float().cpu(), dtype=np.float32)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    d = np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)
    im = Image.fromarray((d * 255).astype(np.uint8)).resize(img.size, Image.BICUBIC)
    im.thumbnail((1024, 1024)); im = im.filter(ImageFilter.GaussianBlur(2))
    im.save(out, optimize=True); n += 1
    if n % 20 == 0: print("depth", n, flush=True)
print(f"DONE depth: {n} maps")
