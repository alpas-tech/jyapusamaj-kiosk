"""Pre-generated narration (W4). Resumable, hash-keyed, one clip at a time.

  python tools/narrate.py en    # Kokoro-82M (Apache-2.0), voice from the character voice profile
  python tools/narrate.py ne    # ngo-nepali-tts-v1 (Apache-2.0, Qwen3-TTS fine-tune), MPS fp32
  python tools/narrate.py new   # facebook/mms-tts-new (CC-BY-NC-4.0) — ONLY sourced Nepal Bhasa text

Inputs : build/narration-jobs-<lang>.json   [{id, text, voice}]   (written by scripts/pipeline/voice.mjs)
Outputs: production/audio-src/<lang>/<id>.wav + <id>.json (text hash, engine, seed, duration, checks)
A clip is regenerated only if its text/voice hash changes. Durations outside a plausible speaking-rate
window are retried with new seeds (TTS models occasionally truncate or babble); persistent failures are
logged, never silently accepted.
"""
import json, sys, time, hashlib
from pathlib import Path
import numpy as np, soundfile as sf, torch

ROOT = Path(__file__).resolve().parents[1]
LANG = sys.argv[1]
SHARD = next((a for a in sys.argv[2:] if a.startswith("--shard=")), None)  # --shard=i/n splits jobs across processes
ONLY = set(a for a in sys.argv[2:] if not a.startswith("--"))
# --max-new=N: exit after N newly generated clips (exit code 3 = more work left). Long MPS runs accumulate memory
# (observed: ~40 GB swap after 3.5 h with two shards), so tools/narrate-loop.sh restarts the process in batches.
MAX_NEW = int(next((a.split("=")[1] for a in sys.argv[2:] if a.startswith("--max-new=")), "0"))
# --jobs=<file> --out=<dir>: another job list with its own output folder (the museum collection: collection:build writes
# build/narration-jobs-collection-<lang>.json, clips go to production/audio-src/collection-<lang>)
ARG = lambda n: next((x.split("=", 1)[1] for x in sys.argv[2:] if x.startswith(f"--{n}=")), None)
jobs = json.loads((ROOT / (ARG("jobs") or f"build/narration-jobs-{LANG}.json")).read_text())
OUT = ROOT / (ARG("out") or f"production/audio-src/{LANG}"); OUT.mkdir(parents=True, exist_ok=True)
DEV = "mps" if torch.backends.mps.is_available() else "cpu"
# plausible chars/second (incl. spaces) per language; outside → retry
# ne: natural narration measured at ~11–13 chars/s; above ~15.5 the Qwen3-TTS fine-tune has dropped words (found by
# forced-alignment scores collapsing on long texts), so the bound is tight and long texts are synthesised per sentence.
RATE = {"en": (8, 22), "ne": (7, 15.5), "new": (4, 22), "zh": (2.5, 7.5), "ja": (3.5, 10), "ko": (3, 10), "th": (6, 20)}.get(LANG, (7, 22))

def key(j): return hashlib.sha1(f"{j['text']}|{j.get('voice')}|{ENGINE}".encode()).hexdigest()[:12]

if LANG == "en":
    ENGINE = "kokoro-82m"
    from kokoro import KPipeline
    pipes = {}
    def synth(text, voice, seed):
        code = voice["voice"][0]  # a=American, b=British
        if code not in pipes: pipes[code] = KPipeline(lang_code=code)
        audio = np.concatenate([a.numpy() for _, _, a in pipes[code](text, voice=voice["voice"], speed=voice.get("speed", 0.95))])
        return audio, 24000
elif LANG == "ne":
    ENGINE = "ngo-nepali-tts-v1"
    from qwen_tts.inference.qwen3_tts_model import Qwen3TTSModel
    m = Qwen3TTSModel.from_pretrained("nepalgetonline/ngo-nepali-tts-v1", device_map=DEV, dtype=torch.float32)
    import re, gc
    def chunks(text, limit=150):
        """Sentences (। ? ! .), merged up to `limit` chars; an over-long sentence is split at commas."""
        sents = [x.strip() for x in re.split(r"(?<=[।?!.])\s+", text) if x.strip()]
        out = []
        for x in sents:
            parts = [x] if len(x) <= limit else [p.strip() for p in re.split(r"(?<=,)\s+", x) if p.strip()]
            for p in parts:
                if out and len(out[-1]) + 1 + len(p) <= limit: out[-1] += " " + p
                else: out.append(p)
        return out
    def synth_one(text, voice, seed):
        torch.manual_seed(seed)
        with torch.inference_mode():
            wavs, sr = m.generate_custom_voice(text=text, speaker=voice["voice"], language="Auto", temperature=0.7, top_p=0.9)
        w = np.asarray(wavs[0], dtype=np.float32).copy(); del wavs
        # the MPS caching allocator keeps a block per sequence length and never shrinks: release it after every chunk
        gc.collect()
        if DEV == "mps": torch.mps.empty_cache()
        return w, sr
    def synth(text, voice, seed):
        # each chunk gets its own rate check and retries, so a dropped clause is caught where it happens
        pieces, sr = [], 24000
        for ci, c in enumerate(chunks(text)):
            best = None
            for a in range(4):
                w, sr = synth_one(c, voice, seed + 31 * ci + 977 * a)
                cps = len(c) / max(len(w) / sr, 0.01)
                good = np.isfinite(w).all() and RATE[0] <= cps <= RATE[1]
                if good: best = w; break
                if best is None or abs(cps - 12) < abs(len(c) / max(len(best) / sr, 0.01) - 12): best = w
            pieces += [best, np.zeros(int(sr * 0.28), dtype=np.float32)]
        return np.concatenate(pieces[:-1]), sr
elif LANG == "new":
    ENGINE = "mms-tts-new"
    from transformers import VitsModel, AutoTokenizer
    tok = AutoTokenizer.from_pretrained("facebook/mms-tts-new"); mdl = VitsModel.from_pretrained("facebook/mms-tts-new")
    def synth(text, voice, seed):
        torch.manual_seed(seed)
        with torch.no_grad(): w = mdl(**tok(text, return_tensors="pt")).waveform[0].numpy()
        return w, mdl.config.sampling_rate
elif jobs and jobs[0]["voice"].get("engine") == "kokoro":  # language packs (content/i18n/voices.json)
    ENGINE = "kokoro-82m"
    from kokoro import KPipeline
    pipe = KPipeline(lang_code=jobs[0]["voice"]["code"], repo_id="hexgrad/Kokoro-82M")
    import re
    lex = ROOT / f"content/i18n/pronunciation/{LANG}.json"
    LEX = json.loads(lex.read_text())["words"] if lex.exists() else {}
    say = lambda t: re.sub(r"\w+", lambda m: LEX.get(m[0].lower(), m[0]), t) if LEX else t  # respelled for the voice only, word for word
    ENGINE += "+lex" + hashlib.sha1(json.dumps(LEX, sort_keys=True).encode()).hexdigest()[:6] if LEX else ""
    def synth(text, voice, seed):
        text = say(text)
        # sentence by sentence: long inputs would be cut at the model's 510-phoneme limit; the pause between sentences is real silence
        out = []
        for s in [x for x in re.split(r"(?<=[。！？])|(?<=[.!?।])\s+", text) if x and x.strip()]:
            out += [np.concatenate([x.audio.numpy() for x in pipe(s.strip(), voice=voice["voice"], speed=0.95)]), np.zeros(int(24000 * 0.22), dtype=np.float32)]
        return np.concatenate(out[:-1]), 24000
elif jobs and jobs[0]["voice"].get("engine") == "voxcpm":  # VoxCPM2 (Apache-2.0) for languages Kokoro lacks
    # The timbre comes from a fixed reference clip per role key (production/audio-src/voice-refs/<key>.flac): synthetic
    # Kokoro voices from this kiosk's own English narration, never a recording of a real person.
    import re
    from voxcpm import VoxCPM
    tts = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, local_files_only=True)
    SR = tts.tts_model.sample_rate
    REFS = ROOT / "production/audio-src/voice-refs"
    ENGINE = "voxcpm2+ref" + hashlib.sha1(b"".join((REFS / f"{k}.flac").read_bytes() for k in ("f", "f2", "m", "m2"))).hexdigest()[:6]
    def synth(text, voice, seed):
        torch.manual_seed(seed); np.random.seed(seed % (2**32))
        ref = str(REFS / f"{voice.get('voice') or 'f'}.flac")
        out = []
        for s in [x for x in re.split(r"(?<=[。！？])|(?<=[.!?।؟])\s+", text) if x and x.strip()]:
            out += [np.asarray(tts.generate(text=s.strip(), reference_wav_path=ref, cfg_value=2.0, inference_timesteps=10), dtype=np.float32),
                    np.zeros(int(SR * 0.22), dtype=np.float32)]
        # stored at 24 kHz, like the Kokoro and Qwen sources of the other languages: 48 kHz WAV sources would need about
        # 0.9 GB per language, and speech loses little above 12 kHz
        from scipy.signal import resample_poly
        a = np.concatenate(out[:-1])
        return (resample_poly(a, 24000, SR).astype(np.float32), 24000) if SR != 24000 else (a, SR)
else:
    sys.exit(f"no narration engine for {LANG}: see content/i18n/voices.json")

done = skipped = failed = 0; t0 = time.time()
for idx, j in enumerate(jobs):
    if ONLY and j["id"] not in ONLY: continue
    if SHARD:
        si, sn = map(int, SHARD.split("=")[1].split("/"))
        if idx % sn != si: continue
    k = key(j); meta_f = OUT / f"{j['id']}.json"; wav_f = OUT / f"{j['id']}.wav"
    if meta_f.exists() and wav_f.exists():
        pm = json.loads(meta_f.read_text())
        if pm.get("engine") == "human-recording":  # a consenting person's recording, placed by `recordings:intake`: never overwrite
            skipped += 1; continue
        if pm.get("hash") == k and (RATE[0] <= pm.get("charsPerSec", 0) <= RATE[1] or len(j["text"]) < 10):
            skipped += 1; continue
        if pm.get("hash") == k and pm.get("tries", 1) >= 2:  # failed the rate check in two full runs (8 seeds): keep, flag, move on
            skipped += 1; failed += 1; continue
    prev_tries = json.loads(meta_f.read_text()).get("tries", 1) if meta_f.exists() and json.loads(meta_f.read_text()).get("hash") == k else 0
    voice = j["voice"]; n = len(j["text"]); best = None
    for attempt in range(4):
        seed = 7000 + attempt * 101 + (int(k, 16) % 997)
        s = time.time(); w, sr = synth(j["text"], voice, seed); el = time.time() - s
        dur = len(w) / sr; cps = n / max(dur, 0.01)
        finite = bool(np.isfinite(w).all()); peak = float(np.abs(w).max()) if finite else 0
        ok = finite and peak > 0.01 and (RATE[0] <= cps <= RATE[1] or (n < 10 and 0.4 <= dur <= 3.0))  # single words carry padding
        cand = dict(w=w, sr=sr, seed=seed, dur=dur, cps=cps, ok=ok, el=el, attempt=attempt)
        if ok: best = cand; break
        if best is None or abs(cps - 13) < abs(best["cps"] - 13): best = cand
    tmp_w = wav_f.with_suffix(".part.wav"); sf.write(tmp_w, best["w"], best["sr"], subtype="PCM_16"); tmp_w.replace(wav_f)  # atomic
    meta = {"id": j["id"], "hash": k, "lang": LANG, "engine": ENGINE, "voice": voice, "seed": best["seed"],
            "text": j["text"], "seconds": round(best["dur"], 3), "charsPerSec": round(best["cps"], 2),
            "attempts": best["attempt"] + 1, "rateCheck": "pass" if best["ok"] else "fail", "tries": prev_tries + 1,
            "generated": time.strftime("%Y-%m-%d")}
    tmp_m = meta_f.with_suffix(".part"); tmp_m.write_text(json.dumps(meta, ensure_ascii=False, indent=1)); tmp_m.replace(meta_f)
    done += 1; failed += (not best["ok"])
    print(f"[{LANG}] {j['id']}: {best['dur']:.1f}s rtf={best['el']/best['dur']:.2f} {'ok' if best['ok'] else 'RATE-FAIL'} "
          f"({done} new, {skipped} cached, {time.time()-t0:.0f}s)", flush=True)
    if MAX_NEW and done >= MAX_NEW:
        print(f"PARTIAL {LANG}: {done} generated this run; restarting to release memory", flush=True); sys.exit(3)
print(f"DONE {LANG}: {done} generated, {skipped} cached, {failed} rate-check failures")
