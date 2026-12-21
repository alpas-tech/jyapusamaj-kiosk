"""Render the kiosk's two base maps from OpenStreetMap geometry (ODbL). No text is drawn into the image:
place names are live, localised labels in the app. Input: build/osm-{patan,valley}.json (Overpass `out geom`).
Usage: tools/.venv/bin/python -I tools/basemap.py"""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
ROOT = Path(__file__).resolve().parent.parent
MAPS = {  # bbox: south, west, north, east
    'patan': dict(b=(27.6650, 85.3095, 27.6810, 85.3365), w=3200),
    'valley': dict(b=(27.600, 85.235, 27.738, 85.460), w=3200),
}
C = dict(land='#e9dcc3', old='#c98a63', oldline='#a9623f', road='#f8f1e2', road2='#fffaf0', water='#8fb0ae', river='#8fb0ae', green='#b9c19a')
out = {}
for name, m in MAPS.items():
    s, w, n, e = m['b']; SS = 2; W = m['w'] * SS
    merc = lambda la: math.log(math.tan(math.pi / 4 + math.radians(la) / 2))
    H = int(W * (merc(n) - merc(s)) / math.radians(e - w))
    P = lambda la, lo: ((lo - w) / (e - w) * W, (merc(n) - merc(la)) / (merc(n) - merc(s)) * H)
    im = Image.new('RGB', (W, H), C['land']); d = ImageDraw.Draw(im)
    els = [x for x in json.loads((ROOT / f'build/osm-{name}.json').read_text())['elements'] if x.get('type') == 'way' and x.get('geometry')]
    pts = lambda x: [P(g['lat'], g['lon']) for g in x['geometry']]
    def line(x, col, px):
        p = pts(x); d.line(p, fill=col, width=int(px * SS), joint='curve')
        for q in p: r = px * SS / 2; d.ellipse((q[0] - r, q[1] - r, q[0] + r, q[1] + r), fill=col)
    for x in els:
        t = x.get('tags', {}); p = pts(x)
        if len(p) > 2 and t.get('leisure') == 'park': d.polygon(p, fill=C['green'])
        if len(p) > 2 and t.get('natural') == 'water': d.polygon(p, fill=C['water'])
    k = 1 if name == 'patan' else 0.62
    for x in els:
        if x.get('tags', {}).get('waterway') == 'river': line(x, C['river'], 26 * k if x['tags'].get('name:en', '').startswith('Bagmati') or 'बागमती' in x['tags'].get('name', '') else 15 * k)
    wid = dict(trunk=17, primary=15, secondary=12, tertiary=10, residential=6, unclassified=6, living_street=6, pedestrian=7)
    for pas in (0, 1):
        for x in els:
            h = x.get('tags', {}).get('highway')
            if h: line(x, '#cdbb98' if pas == 0 else C['road'], (wid.get(h, 5) + (3 if pas == 0 else 0)) * k)
    for x in els:
        t = x.get('tags', {})
        if 'building' in t:
            p = pts(x)
            if len(p) > 2: 
                sacred = t.get('building') in ('temple', 'shrine', 'monastery') or t.get('amenity') == 'place_of_worship' or 'historic' in t
                d.polygon(p, fill='#8b3026' if sacred else C['old'], outline=C['oldline'])
    im = im.resize((W // SS, H // SS), Image.LANCZOS)
    f = ROOT / f'public/media/map/{name}.webp'; im.save(f, quality=82, method=6)
    out[name] = dict(file=f'media/map/{name}.webp', bbox=dict(s=s, w=w, n=n, e=e), width=im.width, height=im.height)
    print(name, im.size, f.stat().st_size // 1024, 'KB')
(ROOT / 'content/map/basemaps.json').write_text(json.dumps(dict(attribution='Map data © OpenStreetMap contributors, ODbL 1.0', retrieved='2026-12-21', maps=out), indent=1, ensure_ascii=False) + '\n')
