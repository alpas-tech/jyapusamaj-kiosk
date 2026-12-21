"""Original synthetic ambient beds (W8).

These are ORIGINAL procedural compositions: drones, filtered noise and soft struck tones. They deliberately do not
imitate any traditional, ceremonial or sacred Newar music, and are labelled in the app as "original synthetic ambient
bed". Authentic recorded music and soundscapes come only from licensed sources (see research/staging/audio-*.json)
and are used only in their own cultural context.

  python tools/ambient.py      -> production/audio-src/beds/<mood>.wav (90 s, seamless loop)
"""
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "production/audio-src/beds"; OUT.mkdir(parents=True, exist_ok=True)
SR, DUR = 48000, 90.0
N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(7)

def loop_lfo(cycles, phase=0.0):  # LFO with an integer number of cycles per loop, so the loop is seamless
    return np.sin(2 * np.pi * cycles * t / DUR + phase)

def drone(freqs, bright=0.3):
    x = np.zeros(N)
    for i, f in enumerate(freqs):
        f = round(f * DUR) / DUR  # integer cycles per loop
        det = round(f * 1.003 * DUR) / DUR
        amp = (0.5 + 0.5 * loop_lfo(1 + i, i)) * (1 / (i + 1))
        x += amp * (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * det * t) + bright * np.sin(2 * np.pi * 2 * f * t) / 2)
    return x

def pink(n):
    w = rng.standard_normal(n); f = np.fft.rfft(w); k = np.arange(len(f)); k[0] = 1
    return np.fft.irfft(f / np.sqrt(k), n)

def soft_hits(freqs, count, decay=2.5, level=0.25):
    x = np.zeros(N)
    for _ in range(count):
        st = int(rng.uniform(0, N)); f = rng.choice(freqs); L = int(SR * decay * 2)
        env = np.exp(-np.arange(L) / (SR * decay / 4)) * np.minimum(1, np.arange(L) / (SR * 0.01))
        tone = env * (np.sin(2 * np.pi * f * np.arange(L) / SR) + 0.3 * np.sin(2 * np.pi * f * 2.76 * np.arange(L) / SR) * np.exp(-np.arange(L) / (SR * 0.4)))
        idx = (st + np.arange(L)) % N  # wrap around so the loop stays seamless
        x[idx] += level * tone
    return x

def lowpass(x, cutoff):
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f / np.sqrt(1 + (fr / cutoff) ** 4), len(x))

MOODS = {
    "warm":    dict(base=[110, 165, 220], hits=[440, 554, 660], n=10, air=0.05, cut=1400),
    "dawn":    dict(base=[130.8, 196, 261.6], hits=[523, 659, 784], n=14, air=0.07, cut=2200),
    "legend":  dict(base=[73.4, 110, 146.8], hits=[293, 349], n=6, air=0.04, cut=900),
    "workshop":dict(base=[98, 147, 196], hits=[392, 494, 587, 740], n=18, air=0.06, cut=1800),
}
meta = {}
for name, m in MOODS.items():
    x = lowpass(drone(m["base"]), m["cut"]) * 0.5
    x += lowpass(pink(N), 600) * m["air"] * (0.6 + 0.4 * loop_lfo(2))
    x += lowpass(soft_hits(m["hits"], m["n"]), 3000)
    st = np.stack([x, np.roll(x, int(SR * 0.013))], 1)  # gentle width
    st /= np.abs(st).max() * 1.12
    sf.write(OUT / f"{name}.wav", st.astype(np.float32), SR, subtype="PCM_16")
    meta[name] = {"seconds": DUR, "loop": True, "kind": "original-synthetic-ambient", "generator": "tools/ambient.py", "licence": "Project original (CC0)"}
(OUT / "beds.json").write_text(__import__("json").dumps(meta, indent=1))
print("beds:", ", ".join(MOODS))
