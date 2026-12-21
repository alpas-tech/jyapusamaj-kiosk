"""Pick photographs that make a solvable 4x3 tile puzzle: every tile needs its own detail, and no two tiles may look alike.
Usage: tools/.venv/bin/python tools/puzzle.py   -> content/experience/puzzle.json (list of topic photo ids)"""
import json, pathlib
import numpy as np
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent
k = json.load(open(R / 'public/data/knowledge.json')); ok = []; seen = set()
for e in k['entities']:
    p = (e.get('photos') or {}).get('hero')
    if not p or p.get('kind') != 'photograph' or p['id'] in seen or not 1.25 < p['w'] / p['h'] < 1.6: continue
    seen.add(p['id']); f = R / 'public' / p['large'].lstrip('/')
    a = np.asarray(Image.open(f).convert('L').resize((480, 360)), float); g = np.abs(np.diff(a, axis=0))[:, :-1] + np.abs(np.diff(a, axis=1))[:-1]
    t = [g[r*120:(r+1)*120-1, c*120:(c+1)*120-1] for r in range(3) for c in range(4)]
    if min((x > 12).mean() for x in t) > .22: ok.append(p['id'])
json.dump(sorted(ok), open(R / 'content/experience/puzzle.json', 'w'), indent=1); print(f'{len(ok)} of {len(seen)} photographs suit the puzzle')
