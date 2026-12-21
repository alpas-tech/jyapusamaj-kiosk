"""Voice-generation evaluation harness.

Generates identical test material with each candidate engine, records speed and technical
audio checks, and measures intelligibility by round-trip ASR (character / word error rate).
Writes production/voice-eval/results.json and the sample WAVs for human listening.

Nepal Bhasa has no available ASR model, so its intelligibility cannot be measured
automatically; samples are produced for native-speaker listening only.
"""
import json, time, re, sys, unicodedata, subprocess
from pathlib import Path
import numpy as np, soundfile as sf, torch

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "production/voice-eval"; OUT.mkdir(parents=True, exist_ok=True)
DEV = "mps" if torch.backends.mps.is_available() else "cpu"

EN = [
    "Lalitpur, also called Patan or Yala, is one of the three royal cities of the Kathmandu Valley.",
    "Every spring, the chariot of Rato Machhindranath is pulled through the streets of Patan.",
    "The Jyapu farmers of Lalitpur have kept their festivals, music and fields alive for generations.",
]
NE = [
    "ललितपुर काठमाडौँ उपत्यकाका तीन पुराना सहरमध्ये एक हो।",
    "हरेक वर्ष रातो मछिन्द्रनाथको रथ पाटनका गल्लीहरूमा तानिन्छ।",
    "ज्यापु किसानहरूले पुस्तौँदेखि आफ्ना चाडपर्व, बाजा र खेतबारी जोगाउँदै आएका छन्।",
]
# Nepal Bhasa: only phrases taken verbatim from the sourced vocabulary entity.
voc = json.loads((ROOT / "content/topics/language/nepal-bhasa-basic-vocabulary.json").read_text())
NEW = [t["term"] for t in voc["nepalBhasa"] if t["term"]][:6]

def tech(w, sr):
    w = np.asarray(w, dtype=np.float32)
    peak = float(np.max(np.abs(w))) if w.size else 0
    return {"seconds": round(len(w) / sr, 2), "peak": round(peak, 3), "clipped": bool(peak >= 0.999),
            "silent": bool(peak < 0.01), "finite": bool(np.isfinite(w).all())}

def norm(s):
    s = unicodedata.normalize("NFC", s.lower())
    return re.sub(r"[^\w\s]", "", s).split()

def lev(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[len(b)]

def scores(ref, hyp):
    r, h = norm(ref), norm(hyp)
    rc, hc = "".join(r), "".join(h)
    return {"cer": round(lev(rc, hc) / max(1, len(rc)), 3), "wer": round(lev(r, h) / max(1, len(r)), 3), "asr": hyp}

results = {"device": DEV, "engines": {}}
def record(engine, lang, i, text, wav, sr, secs):
    f = OUT / f"{engine}_{lang}_{i}.wav"; sf.write(f, wav, sr)
    e = results["engines"].setdefault(engine, {"lang": lang, "samples": []})
    e["samples"].append({"text": text, "file": str(f.relative_to(ROOT)), "rtf": round(secs / max(0.01, len(wav) / sr), 2), **tech(wav, sr)})
    print(f"  {engine} {lang} {i}: {len(wav)/sr:.1f}s audio in {secs:.1f}s", flush=True)

which = sys.argv[1:] or ["kokoro", "say", "ngo", "mms_new"]

if "kokoro" in which:
    from kokoro import KPipeline
    pipe = KPipeline(lang_code="b")  # British English G2P
    for voice in ["bf_emma", "bm_george", "bf_isabella", "bm_fable"]:
        for i, t in enumerate(EN):
            s = time.time(); audio = np.concatenate([a.numpy() for _, _, a in pipe(t, voice=voice, speed=0.95)])
            record(f"kokoro-{voice}", "en", i, t, audio, 24000, time.time() - s)

if "kokoro_a" in which:  # American-English voices (Kokoro's highest-graded voices)
    from kokoro import KPipeline
    pipe = KPipeline(lang_code="a")
    for voice in ["af_heart", "af_bella", "am_michael", "am_fenrir"]:
        for i, t in enumerate(EN):
            s = time.time(); audio = np.concatenate([a.numpy() for _, _, a in pipe(t, voice=voice, speed=0.95)])
            record(f"kokoro-{voice}", "en", i, t, audio, 24000, time.time() - s)

if "say" in which:  # baseline: the previous narration engine
    for i, t in enumerate(EN):
        f = OUT / "tmp.aiff"; s = time.time()
        subprocess.run(["say", "-v", "Rishi", "-r", "160", "-o", str(f), t], check=True)
        w, sr = sf.read(f); record("macos-say-Rishi", "en", i, t, w, sr, time.time() - s)

if "ngo" in which:
    from qwen_tts.inference.qwen3_tts_model import Qwen3TTSModel
    m = Qwen3TTSModel.from_pretrained("nepalgetonline/ngo-nepali-tts-v1", device_map=DEV, dtype=torch.float32)
    for spk in ["nepal_female", "nepal_male"]:
        for i, t in enumerate(NE):
            torch.manual_seed(1000 + i); s = time.time()
            wavs, sr = m.generate_custom_voice(text=t, speaker=spk, language="Auto", temperature=0.7, top_p=0.9)
            record(f"ngo-{spk}", "ne", i, t, wavs[0], sr, time.time() - s)
    # Can the Nepali model read Nepal Bhasa? (It was not trained on it — tested, not assumed.)
    for i, t in enumerate(NEW[:3]):
        torch.manual_seed(2000 + i); s = time.time()
        wavs, sr = m.generate_custom_voice(text=t, speaker="nepal_female", language="Auto", temperature=0.7, top_p=0.9)
        record("ngo-nepal_female-on-newar", "new", i, t, wavs[0], sr, time.time() - s)
    del m

if "mms_new" in which:
    from transformers import VitsModel, AutoTokenizer
    tok = AutoTokenizer.from_pretrained("facebook/mms-tts-new"); mdl = VitsModel.from_pretrained("facebook/mms-tts-new")
    vocab = set(tok.get_vocab())
    for i, t in enumerate(NEW):
        unknown = sorted({c for c in t if c not in vocab and not c.isspace()})
        s = time.time(); inp = tok(t, return_tensors="pt"); torch.manual_seed(3000 + i)
        with torch.no_grad(): w = mdl(**inp).waveform[0].numpy()
        record("mms-tts-new", "new", i, t, w, mdl.config.sampling_rate, time.time() - s)
        results["engines"]["mms-tts-new"]["samples"][-1]["unknownChars"] = unknown

# ---- round-trip intelligibility ----
from transformers import pipeline
# Whisper large-v3-turbo on CPU judges both English and Nepali (MPS Whisper and ngo-nepali-asr-v2 produced
# garbage tokens in testing). Whisper's own Nepali spelling variance inflates Nepali CER.
asr = pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", device="cpu")
import librosa
for name, e in results["engines"].items():
    for smp in e["samples"]:
        wav, sr = sf.read(ROOT / smp["file"]); wav = wav.astype(np.float32)
        if sr != 16000: wav = librosa.resample(wav, orig_sr=sr, target_sr=16000)
        if e["lang"] in ("en", "ne"):
            hyp = asr({"raw": wav, "sampling_rate": 16000}, generate_kwargs={"language": {"en": "english", "ne": "nepali"}[e["lang"]]})["text"]
            smp.update(scores(smp["text"], hyp))
    errs = [s["cer"] for s in e["samples"] if "cer" in s]
    e["meanCER"] = round(float(np.mean(errs)), 3) if errs else None
    e["meanRTF"] = round(float(np.mean([s["rtf"] for s in e["samples"]])), 2)
    e["defects"] = sum(s["clipped"] or s["silent"] or not s["finite"] for s in e["samples"])
    print(f"{name:32s} lang={e['lang']} CER={e['meanCER']} RTF={e['meanRTF']} defects={e['defects']}")

prev = json.loads((OUT / "results.json").read_text()) if (OUT / "results.json").exists() else {"engines": {}}
prev["engines"].update(results["engines"]); prev["device"] = DEV
(OUT / "results.json").write_text(json.dumps(prev, ensure_ascii=False, indent=2))
