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
# ---- generated environmental soundscapes (2026-12-23): sounds of places, never music, never a recording ----
def band(x, lo, hi):
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    fr[0] = 1e-3  # smooth (4th-order-like) edges: a brick-wall cut would ring as a steady tone across the whole loop
    return np.fft.irfft(f / np.sqrt(1 + (lo / fr) ** 4) / np.sqrt(1 + (fr / hi) ** 4), len(x))

def place(event, count, level=1.0):  # drop a short event at random times, wrapping round so the loop stays seamless
    x = np.zeros(N)
    for _ in range(count):
        e = event(); st = int(rng.uniform(0, N)); x[(st + np.arange(len(e))) % N] += level * e
    return x

def slow_mod(k=4, depth=0.5):  # smooth random swell from integer-cycle LFOs
    m = sum(loop_lfo(int(rng.integers(1, 9)), rng.uniform(0, 6.28)) for _ in range(k)) / k
    return 1 - depth / 2 + depth / 2 * m

def drop():
    L = int(SR * rng.uniform(0.004, 0.02)); n = rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4))
    return n * rng.uniform(0.2, 1.0)

def bubble():
    L = int(SR * rng.uniform(0.03, 0.09)); tt = np.arange(L) / SR; f0 = rng.uniform(350, 1100)
    return np.sin(2 * np.pi * (f0 * tt + 2400 * tt ** 2)) * np.exp(-tt / (L / SR / 3)) * rng.uniform(0.3, 1)

def chirp_call():
    notes = int(rng.integers(2, 6)); out = []
    base = rng.uniform(2600, 4800)
    for _ in range(notes):
        L = int(SR * rng.uniform(0.05, 0.14)); tt = np.arange(L) / SR; sweep = rng.uniform(-1800, 1800)
        out.append(np.sin(2 * np.pi * (base * tt + sweep * tt ** 2 / (L / SR))) * np.sin(np.pi * np.arange(L) / L) ** 2)
        out.append(np.zeros(int(SR * rng.uniform(0.03, 0.12))))
    return np.concatenate(out) * rng.uniform(0.2, 0.7)

def coo():  # a pigeon-like low coo: three soft hums with a slight fall
    out = []
    for i in range(3):
        L = int(SR * rng.uniform(0.25, 0.5)); tt = np.arange(L) / SR; f = rng.uniform(380, 470) * (1 - 0.12 * tt / (L / SR))
        ph = 2 * np.pi * np.cumsum(f) / SR; out.append((np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.sin(np.pi * np.arange(L) / L) ** 1.5); out.append(np.zeros(int(SR * 0.08)))
    return lowpass(np.concatenate(out), 1200) * rng.uniform(0.2, 0.5)

def cricket():
    L = int(SR * rng.uniform(0.12, 0.25)); tt = np.arange(L) / SR; f = rng.uniform(4200, 5200)
    gate = np.clip(np.sin(2 * np.pi * rng.uniform(25, 40) * tt), 0, 1) ** 2  # smooth pulses, no clicks
    return np.sin(2 * np.pi * f * tt) * gate * np.sin(np.pi * np.arange(L) / L) * rng.uniform(0.15, 0.4)

def step():
    L = int(SR * 0.05); return lowpass(rng.standard_normal(L) * np.exp(-np.arange(L) / (SR * 0.008)), 900) * rng.uniform(0.2, 0.6)

breeze = lambda lvl: lowpass(pink(N), 500) * lvl * slow_mod(3, 0.8)
PLACES = {
    # steady rain on tiled roofs and paving, with drips
    "rain":   lambda: lowpass(pink(N), 5000) * 0.55 * slow_mod(3, 0.3) + band(place(drop, 9000, 0.5), 1500, 9000) + lowpass(place(drop, 500, 1.2), 2500),
    # water running from a stone spout into a basin
    "water":  lambda: band(rng.standard_normal(N), 300, 4000) * 0.12 * slow_mod(6, 0.4) + place(bubble, 2600, 0.35) + breeze(0.04),
    # open fields: breeze and birds
    "fields": lambda: breeze(0.12) + band(place(chirp_call, 95, 0.5), 1800, 9000),
    # a quiet brick courtyard: distant murmur, pigeons, footsteps
    "town":   lambda: band(pink(N), 180, 1400) * 0.10 * slow_mod(5, 0.6) + place(coo, 26, 1.0) + place(step, 160, 0.5) + breeze(0.03),
    # evening: crickets and a light breeze
    "night":  lambda: place(cricket, 900, 0.6) + breeze(0.05),
    # a festival crowd heard from the edge of a square: many voices, no music
    "crowd":  lambda: band(pink(N), 250, 3200) * 0.5 * slow_mod(6, 0.7) + band(place(step, 900, 0.35), 100, 1200),
}
meta = {}
for name, make in PLACES.items():
    x = make(); st = np.stack([x, np.roll(x, int(SR * 0.021))], 1); st /= np.abs(st).max() * 1.12
    sf.write(OUT / f"{name}.wav", st.astype(np.float32), SR, subtype="PCM_16")
    meta[name] = {"seconds": DUR, "loop": True, "kind": "generated-environmental-ambience", "generator": "tools/ambient.py", "licence": "Project original (CC0)",
                  "note": "procedurally generated sound of a place; not a field recording and not music"}
for name, m in MOODS.items():
    x = lowpass(drone(m["base"]), m["cut"]) * 0.5
    x += lowpass(pink(N), 600) * m["air"] * (0.6 + 0.4 * loop_lfo(2))
    x += lowpass(soft_hits(m["hits"], m["n"]), 3000)
    st = np.stack([x, np.roll(x, int(SR * 0.013))], 1)  # gentle width
    st /= np.abs(st).max() * 1.12
    sf.write(OUT / f"{name}.wav", st.astype(np.float32), SR, subtype="PCM_16")
    meta[name] = {"seconds": DUR, "loop": True, "kind": "original-synthetic-ambient", "generator": "tools/ambient.py", "licence": "Project original (CC0)"}
(OUT / "beds.json").write_text(__import__("json").dumps(meta, indent=1))
print("beds:", ", ".join([*PLACES, *MOODS]))
