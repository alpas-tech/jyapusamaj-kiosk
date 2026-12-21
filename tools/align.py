"""Forced alignment (W5): real word and character timings for every narration clip.

  python tools/align.py <lang> [ids...]     # lang = en | ne | new

Uses torchaudio's MMS_FA bundle: a wav2vec2 CTC aligner trained on 1,100+ languages. Model weights are
CC-BY-NC-4.0; they are used only as an offline measuring tool, and only the resulting timestamps ship.
Devanagari text is romanised with uroman, the romaniser MMS_FA was trained with. Each original word keeps its own
span, so subtitles show the real script with measured timings.

Output: production/audio-src/<lang>/<id>.align.json
  { id, hash, words:[{w, start, end, score}], chars:[{c, start, end}], duration, meanScore }
Character spans are romanised letters; the lip-sync step maps them to visemes.
"""
import json, sys, re, unicodedata
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchaudio, librosa

ROOT = Path(__file__).resolve().parents[1]
LANG = sys.argv[1]; ONLY = set(sys.argv[2:])
SRC = ROOT / "production/audio-src" / LANG
bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=False).eval()
tokenizer, aligner = bundle.get_tokenizer(), bundle.get_aligner()
DICT = bundle.get_dict(star=None)
SR = bundle.sample_rate

if LANG != "en":
    import uroman as ur
    U = ur.Uroman()

if LANG == "ja":
    import fugashi
    TAG = fugashi.Tagger()
if LANG == "zh":
    import jieba
def segment(text):
    """Words for scripts written without spaces; punctuation stays with the word before it."""
    if LANG == "zh": parts = [(w, w) for w in jieba.cut(text) if w.strip()]
    elif LANG == "ja": parts = [(w.surface, getattr(w.feature, "pron", None) or getattr(w.feature, "kana", None) or w.surface) for w in TAG(text)]  # kanji are read by the dictionary, not as Chinese
    else: return None
    out = []
    for w, r in parts:
        if out and not re.search(r"\w", w): out[-1] = (out[-1][0] + w, out[-1][1])
        else: out.append((w, r))
    return out
def romanise(word):
    if LANG == "en": r = word
    else: r = U.romanize_string(word)
    r = unicodedata.normalize("NFKD", r.lower())
    r = "".join(c for c in r if c in DICT)
    return r

def tokens(text):
    seg = segment(text)
    if seg: return [(w, romanise(re.sub(r"[^\w]", "", r))) for w, r in seg]
    raw = [w for w in re.split(r"\s+", text) if w]
    out = []
    for w in raw:
        rom = romanise(re.sub(r"[।॥,.;:!?\"“”‘’()\[\]—–-]", " ", w).replace(" ", ""))
        out.append((w, rom))
    return out

n = 0
for meta_f in sorted(SRC.glob("*.json")):
    if meta_f.name.endswith(".align.json"): continue
    meta = json.loads(meta_f.read_text()); cid = meta["id"]
    if ONLY and cid not in ONLY: continue
    out_f = SRC / f"{cid}.align.json"
    if out_f.exists():  # same text AND same take (a regenerated clip with the same text has a different duration)
        prev = json.loads(out_f.read_text())
        if prev.get("hash") == meta["hash"] and abs(prev.get("duration", -1) - meta["seconds"]) < 0.06: continue
    wav, sr = sf.read(SRC / f"{cid}.wav", dtype="float32")
    if wav.ndim > 1: wav = wav.mean(1)
    if sr != SR: wav = librosa.resample(wav, orig_sr=sr, target_sr=SR)
    toks = tokens(meta["text"])
    keep = [(w, r) for w, r in toks if r]  # punctuation-only tokens have no audio
    with torch.inference_mode():
        emission, _ = model(torch.from_numpy(wav)[None])
        spans = aligner(emission[0], tokenizer([r for _, r in keep]))
    ratio = len(wav) / SR / emission.shape[1]
    words, chars, scores = [], [], []
    for (w, r), sp in zip(keep, spans):
        st, en = sp[0].start * ratio, sp[-1].end * ratio
        sc = float(np.mean([s.score for s in sp])); scores.append(sc)
        words.append({"w": w, "start": round(st, 3), "end": round(en, 3), "score": round(sc, 3)})
        for ch, s in zip(r, sp): chars.append({"c": ch, "start": round(s.start * ratio, 3), "end": round(s.end * ratio, 3)})
    # attach punctuation-only tokens to the previous word so the display text is complete
    if len(keep) != len(toks):
        merged, it = [], iter(words)
        for w, r in toks:
            if r: merged.append(dict(next(it)))
            elif merged: merged[-1]["w"] += " " + w
        words = merged
    rec = {"id": cid, "hash": meta["hash"], "lang": LANG, "aligner": "torchaudio MMS_FA + uroman" if LANG != "en" else "torchaudio MMS_FA",
           "duration": round(len(wav) / SR, 3), "meanScore": round(float(np.mean(scores)), 3) if scores else None, "words": words, "chars": chars}
    out_f.write_text(json.dumps(rec, ensure_ascii=False))
    n += 1
    if n % 25 == 0: print(f"[{LANG}] aligned {n}", flush=True)
print(f"DONE align {LANG}: {n} clips")
