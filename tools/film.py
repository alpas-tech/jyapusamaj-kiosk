"""Per-language story films (W10): living-photograph parallax, crossfades, burned-in photo credits, narration over a
ducked ambient bed, measured (forced-alignment) subtitles as a soft track.

  python tools/film.py <lang> [storyId ...] [--draft]     # lang = en | ne | new ; --draft = 960x540 quick check

Reads public/data/knowledge.json (run content:integrate first). A film is made for a language only when EVERY scene
has narration in that language; nothing is silently mixed across languages.
Output: public/media/films/<lang>/<storyId>.mp4 (H.264 High@4.1, yuv420p, 30 fps, AAC 48 kHz; Rockchip-decodable)
        + manifests/FILM_MANIFEST.json entries (via the film:register stage).
"""
import json, sys, subprocess, hashlib, tempfile, math, shutil
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]; PUB = ROOT / "public"
args = [a for a in sys.argv[1:] if not a.startswith("--")]; DRAFT = "--draft" in sys.argv
LANG, ONLY = args[0], set(args[1:])
RENDER_VERSION = 7  # bump when the renderer's output changes
W, H = (960, 540) if DRAFT else (1920, 1080); FPS = 30; XF = 1.0; TAIL = 1.2
OUT = PUB / "media/films" / LANG; OUT.mkdir(parents=True, exist_ok=True)
K = json.loads((PUB / "data/knowledge.json").read_text())
ents = {e["id"]: e for e in K["entities"]}
FONT = str(PUB / ("fonts/NotoSansDevanagari.ttf" if LANG in ("ne", "new") else "fonts/NotoSans.ttf"))  # the Devanagari face also covers Latin
# on-screen labels come from the app's UI string bundles, so films and kiosk use identical (reviewed) wording.
# Nepal Bhasa has no verified strings for these, so "new" films (none exist yet) would use the Nepali wording.
def _labels(lang):
    u = json.loads((ROOT / f"content/translations/ui.{lang}.json").read_text())
    return {"animated": u["animatedPhoto"], "artwork": u["artworkReproduction"], "unknown": u["unknownCreator"], "recon": u["reconstruction"], "object": u["museumObject"]}
LABELS = {"en": _labels("en"), "ne": _labels("ne")}; LABELS["new"] = LABELS["ne"]

def cover(img, w, h, zoom):
    ih, iw = img.shape[:2]; s = max(w / iw, h / ih) * zoom
    r = cv2.resize(img, (math.ceil(iw * s), math.ceil(ih * s)), interpolation=cv2.INTER_AREA)
    y, x = (r.shape[0] - h) // 2, (r.shape[1] - w) // 2
    return r[y:y + h, x:x + w]

def frame_fit(img, w, h):
    """The whole picture, never cropped: upright, square and drawn pictures sit over a soft, darkened fill of themselves."""
    ih, iw = img.shape[:2]
    if iw / ih >= 1.25: return cover(img, w, h, 1.0)
    bg = cv2.GaussianBlur(cover(img, w // 4, h // 4, 1.0), (0, 0), 9); bg = cv2.resize(bg, (w, h), interpolation=cv2.INTER_LINEAR) * 0.42
    s = min(w / iw, h * 0.94 / ih); fw, fh = int(iw * s), int(ih * s)
    fg = cv2.resize(img, (fw, fh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    out = bg.astype(np.uint8); y, x = (h - fh) // 2, (w - fw) // 2; out[y:y + fh, x:x + fw] = fg
    return out

class Shot:
    """One scene's moving picture: a slow push-in and drift of the whole, unaltered picture."""
    def __init__(self, photo, image, seed, dur):
        self.dur, self.seed = dur, seed
        if photo:
            src = cv2.imread(str(PUB / photo["master"]), cv2.IMREAD_COLOR)
            self.img = frame_fit(src, int(W * 1.12), int(H * 1.12)).astype(np.float32)
            d = None  # depth-map parallax removed (it warped faces and edges); the whole picture zooms and pans as one
            self.depth = (cover(d, int(W * 1.12), int(H * 1.12), 1.0).astype(np.float32) / 255 - 0.5) if d is not None else None
            self.kind = photo.get('kind') or 'photograph'
            cap = photo['caption'] if len(photo['caption']) <= 110 else photo['caption'][:108].rsplit(' ', 1)[0].rstrip(',;:') + '…'
            kind = {'artwork': LABELS[LANG]['artwork'] + '  ·  ', 'object': LABELS[LANG]['object'] + '  ·  '}.get(self.kind, '')
            who = '' if self.kind == 'object' else f"{photo.get('creator') or LABELS[LANG]['unknown']} · "
            self.label = f"{kind}{cap}  ·  {who}{photo['licence']} · {photo.get('source') or 'Wikimedia Commons'}" + (f"  ·  {LABELS[LANG]['animated']}" if d is not None else "")
        else:  # labelled reconstruction (SVG rasterised)
            png = Path(tempfile.gettempdir()) / f"recon-{hashlib.sha1(image.encode()).hexdigest()[:10]}.png"
            # Chrome renders the SVG exactly as the kiosk does (ImageMagick's MSVG renderer fails on some text runs)
            if not png.exists(): subprocess.run(["node", str(ROOT / "scripts/media/rasterize.mjs"), str(png), str(PUB / image.lstrip("/"))], check=True)
            src = cv2.imread(str(png)); self.img = frame_fit(src, int(W * 1.12), int(H * 1.12)).astype(np.float32); self.depth = None
            self.label = LABELS[LANG]['recon']; self.kind = 'reconstruction'
        h, w = self.img.shape[:2]
        self.gx, self.gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
        self.ox, self.oy = (w - W) / 2, (h - H) / 2
        self.overlay = credit_overlay(self.label)

    def frame(self, t):
        p = t / max(self.dur, 0.01); s = self.seed
        zoom = 1.0 + 0.06 * p                               # slow dolly-in over the scene
        cx = math.sin(t * 0.22 + s) * 0.022; cy = math.sin(t * 0.15 + 2 * s) * 0.010
        mx = (self.gx - W / 2) / zoom + W / 2 + self.ox; my = (self.gy - H / 2) / zoom + H / 2 + self.oy
        if self.depth is not None:
            dd = cv2.remap(self.depth, mx, my, cv2.INTER_LINEAR)
            mx = mx + cx * W * dd; my = my + cy * H * dd
        else:
            mx = mx + cx * W * 0.15; my = my + cy * H * 0.15
        f = cv2.remap(self.img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        return f

def credit_overlay(text):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fs = max(12, H // 60); font = ImageFont.truetype(FONT, fs)
    tw = d.textlength(text, font=font); x, y = W - tw - fs * 1.6, H - fs * 2.6
    d.rectangle([x - fs * 0.6, y - fs * 0.4, W - fs * 1.0, y + fs * 1.5], fill=(0, 0, 0, 120))
    d.text((x, y), text, font=font, fill=(240, 232, 214, 235))
    a = np.asarray(im).astype(np.float32); return a[..., :3][..., ::-1].copy(), a[..., 3:] / 255  # BGR, alpha

def comp(f, ov):
    rgb, a = ov; return f * (1 - a) + rgb * a

def ts(s): h, m = int(s // 3600), int(s // 60) % 60; return f"{h:02d}:{m:02d}:{s % 60:06.3f}"

def lines(words, maxc=42):
    out, cur = [], []
    for w in words:
        if cur and (len(" ".join(x[0] for x in cur)) + len(w[0]) + 1 > maxc or w[2] - cur[0][1] > 6): out.append(cur); cur = []
        cur.append(w)
        if w[0].rstrip('"”’')[-1:] in "।॥.?!": out.append(cur); cur = []
    if cur: out.append(cur)
    return [(c[0][1], c[-1][2], " ".join(x[0] for x in c)) for c in out]

done, skipped = [], []
for s in K["stories"]:
    if ONLY and s["id"] not in ONLY: continue
    voices = [sc["voice"].get(LANG) for sc in s["scenes"]]
    if not all(voices): skipped.append(s["id"]); continue
    e = ents[s["entityId"]]; pool = [p for p in [e["photos"]["hero"], *e["photos"]["gallery"]] if p]
    key = hashlib.sha1(json.dumps([RENDER_VERSION, LANG, W, s["bed"],
        [[(sc.get("photo") or {}).get(k) for k in ("id", "caption", "kind", "depth")] for sc in s["scenes"]], [[p.get(k) for k in ("id", "caption", "kind", "depth")] for p in pool],
        [[v["audio"], (PUB / v["audio"]).stat().st_size, v.get("timing")] for v in voices]]).encode()).hexdigest()[:12]  # any visible or audible change re-renders
    out = OUT / f"{s['id']}.mp4"; meta_f = OUT / f"{s['id']}.json"
    if out.exists() and meta_f.exists() and json.loads(meta_f.read_text()).get("hash") == key: continue
    durs = [v["duration"] + TAIL for v in voices]
    starts = [sum(durs[:i]) - XF * i for i in range(len(durs))]; total = starts[-1] + durs[-1]
    shots = []
    for i, sc in enumerate(s["scenes"]):
        ph = sc.get("photo") or (pool[i % len(pool)] if pool else None)
        # never the same photograph twice in a row: the scene's own labelled drawing tells that part instead (as in the app)
        if ph and not sc.get("photo") and shots and getattr(shots[-1], "pid", None) == ph.get("id") and sc.get("image"): ph = None
        shots.append(Shot(ph, sc["image"], i, durs[i])); shots[-1].pid = ph.get("id") if ph else None
    tmp = Path(tempfile.mkdtemp(prefix="film-"))
    # --- picture
    enc = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast" if DRAFT else "medium", "-crf", "23", "-maxrate", "4500k", "-bufsize", "9M", "-profile:v", "high", "-level", "4.1",  # capped VBR: ~34 MB/min max
           "-pix_fmt", "yuv420p", "-g", str(FPS * 2), "-movflags", "+faststart", str(tmp / "v.mp4")]
    pr = subprocess.Popen(enc, stdin=subprocess.PIPE)
    n = int(total * FPS)
    for k in range(n):
        t = k / FPS; f = None
        for i, sh in enumerate(shots):
            lt = t - starts[i]
            if lt < 0 or lt > durs[i]: continue
            fr = comp(sh.frame(lt), sh.overlay)
            a = min(1.0, lt / XF) if i > 0 else 1.0
            f = fr if f is None or a >= 1 else f * (1 - a) + fr * a
        if k < FPS * 0.8: f = f * (k / (FPS * 0.8))                     # fade in from black
        if k > n - FPS * 1.2: f = f * max(0, (n - k) / (FPS * 1.2))     # fade out
        pr.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
    pr.stdin.close(); pr.wait()
    # --- sound: narration placed at scene starts, bed ducked by sidechain, mastered to −16 LUFS
    ins, flt = [], []
    for i, v in enumerate(voices):
        ins += ["-i", str(PUB / v["audio"])]; flt.append(f"[{i}:a]adelay={int((starts[i] + 0.4) * 1000)}:all=1,aformat=sample_rates=48000:channel_layouts=stereo[n{i}]")
    nv = len(voices); flt.append("".join(f"[n{i}]" for i in range(nv)) + f"amix=inputs={nv}:normalize=0,apad=whole_dur={total:.2f}[nar]")
    if s.get("bed"):
        ins += ["-stream_loop", "-1", "-i", str(PUB / s["bed"]["file"])]
        flt.append(f"[{nv}:a]atrim=0:{total:.2f},afade=t=in:d=2,afade=t=out:st={max(0, total - 2.5):.2f}:d=2.5,aformat=sample_rates=48000:channel_layouts=stereo[bed]")
        flt.append("[nar]asplit=2[nar1][sc]"); flt.append("[bed][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=600[duck]")
        flt.append("[nar1][duck]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[mix]")
    else: flt.append("[nar]loudnorm=I=-16:TP=-1.5:LRA=11[mix]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[mix]", "-t", f"{total:.2f}", "-ar", "48000", "-c:a", "aac", "-b:a", "160k", str(tmp / "a.m4a")], check=True)
    # --- subtitles from measured word timings
    cues = []
    for i, v in enumerate(voices):
        if not v.get("timing"): continue
        tm = json.loads((PUB / v["timing"]).read_text())
        for a, b, txt in lines(tm["words"]): cues.append((starts[i] + 0.4 + a, starts[i] + 0.4 + b + 0.25, txt))
    srt = tmp / "s.srt"; srt.write_text("\n".join(f"{k + 1}\n{ts(a).replace('.', ',')} --> {ts(b).replace('.', ',')}\n{t}\n" for k, (a, b, t) in enumerate(cues)), encoding="utf-8")
    iso = {"en": "eng", "ne": "nep", "new": "new"}[LANG]
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / "v.mp4"), "-i", str(tmp / "a.m4a"), "-i", str(srt), "-map", "0:v", "-map", "1:a", "-map", "2:s",
                    "-c:v", "copy", "-c:a", "copy", "-c:s", "mov_text", "-metadata:s:a:0", f"language={iso}", "-metadata:s:s:0", f"language={iso}",
                    "-movflags", "+faststart", "-f", "mp4", str(out) + ".part"], check=True)
    Path(str(out) + ".part").replace(out)  # atomic: a failed render never leaves a truncated film behind
    # browsers do not display MP4 mov_text tracks, so the kiosk loads the same cues as a WebVTT <track>
    out.with_suffix(".vtt").write_text("WEBVTT\n\n" + "\n".join(f"{k + 1}\n{ts(a)} --> {ts(b)} line:82%\n{t}\n" for k, (a, b, t) in enumerate(cues)), encoding="utf-8")  # above the burned-in credit
    shutil.rmtree(tmp)
    meta_f.write_text(json.dumps({"id": s["id"], "lang": LANG, "hash": key, "file": str(out.relative_to(PUB)), "duration": round(total, 2), "width": W, "height": H,
                                  "subtitleCues": len(cues), "scenes": len(shots), "photographs": sum(1 for x in shots if x.kind == "photograph"), "artworks": sum(1 for x in shots if x.kind == "artwork"), "museumObjects": sum(1 for x in shots if x.kind == "object"),
                                  "reconstructions": sum(1 for x in shots if x.kind == "reconstruction"),
                                  "bed": s.get("bed", {}) and s["bed"]["file"]}, indent=1))
    done.append(s["id"]); print(f"[{LANG}] {s['id']}: {total:.1f}s, {len(shots)} scenes", flush=True)
print(f"DONE film {LANG}: {len(done)} rendered, {len(skipped)} skipped (narration incomplete in {LANG})")
