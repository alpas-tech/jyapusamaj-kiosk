"""Build the NEWA brand assets from one geometric source: logos, icons, patterns, React/Android path data.
The mark is an original drawing: a carved Newa window (stepped lintel and sill wider than the frame, diagonal
lattice) with a lamp flame in its central opening. Wordmarks are shaped with HarfBuzz and stored as outlines.
Usage: tools/.venv/bin/python -I tools/brand.py"""
import json
from pathlib import Path
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / 'public/brand'; OUT.mkdir(exist_ok=True)
RED, GOLD, WOOD, IVORY, BLACK = '#8B3026', '#D4AF67', '#38251C', '#F6EFE3', '#171513'

# ---- the mark, on a 240 x 240 grid -------------------------------------------------------------------
LINTEL = 'M12 58 L22 40 H56 L64 28 H176 L184 40 H218 L228 58 L214 66 H26 Z'
CREST = 'M92 22 Q120 -2 148 22 Z'
SILL = 'M26 196 H214 L228 204 L216 222 H24 L12 204 Z'
JAMBS = 'M44 72 H64 V190 H44 Z M176 72 H196 V190 H176 Z'
WINGS = 'M38 78 L14 86 Q26 108 16 134 Q28 156 18 180 L38 184 Z M202 78 L226 86 Q214 108 224 134 Q212 156 222 180 L202 184 Z'
FRAME = 'M70 72 H170 V190 H70 Z M78 80 V182 H162 V80 Z'
FLAME = 'M120 100 C132 116 141 126 141 140 C141 153 132 161 120 161 C108 161 99 153 99 140 C99 126 108 116 120 100 Z M120 126 C114 134 111 138 111 143 C111 149 115 152 120 152 C125 152 129 149 129 143 C129 138 126 134 120 126 Z'
def lattice():
    x0, x1, y0, y1 = 78, 162, 80, 182; segs = []; step = 17; c = (120, 131); r = 31
    for sgn in (1, -1):
        for k in range(-200, 420, step):
            pts = []
            for i in range(0, 85 * 4 + 1):
                x = x0 + i / 4; y = sgn * (x - 120) + k
                inside = y0 <= y <= y1 and abs(x - c[0]) + abs(y - c[1]) > r + 6
                if inside: pts.append((x, y))
                elif len(pts) > 1: segs.append((pts[0], pts[-1])); pts = []
                else: pts = []
            if len(pts) > 1: segs.append((pts[0], pts[-1]))
    return ' '.join(f'M{a[0]:.1f} {a[1]:.1f} L{b[0]:.1f} {b[1]:.1f}' for a, b in segs if abs(a[0] - b[0]) > 3)
LAT = lattice(); DIAMOND = 'M120 94 L157 131 L120 168 L83 131 Z'
def mark(wood, glow, lat=None, bg=None):
    lat = lat or wood
    return (f'<rect width="240" height="240" fill="{bg}"/>' if bg else '') + (f'<path d="{CREST}" fill="{glow}"/><path fill="{wood}" d="{LINTEL} {SILL} {JAMBS} {WINGS}"/>'
        f'<path fill="{wood}" fill-rule="evenodd" d="{FRAME}"/><path d="{LAT}" stroke="{lat}" stroke-width="3.6" fill="none"/>'
        f'<path d="{DIAMOND}" fill="none" stroke="{wood}" stroke-width="5"/><path fill="{glow}" fill-rule="evenodd" d="{FLAME}"/>')

# ---- outlined, correctly shaped text ---------------------------------------------------------------------
_cache = {}
def outline(text, font, size, wght=None, track=0):
    key = (font, wght)
    if key not in _cache:
        tt = TTFont(ROOT / 'public/fonts' / font)
        if wght and 'fvar' in tt: tt = instantiateVariableFont(tt, {'wght': wght} | ({'wdth': 100} if any(a.axisTag == 'wdth' for a in tt['fvar'].axes) else {}))
        tmp = ROOT / f'build/_{Path(font).stem}-{wght}.ttf'; tmp.parent.mkdir(exist_ok=True); tt.save(tmp)
        _cache[key] = (TTFont(tmp), hb.Font(hb.Face(hb.Blob.from_file_path(str(tmp)))))
    tt, hf = _cache[key]; gs = tt.getGlyphSet(); order = tt.getGlyphOrder(); upm = tt['head'].unitsPerEm; s = size / upm
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(hf, b)
    x = 0; d = []
    for i, p in zip(b.glyph_infos, b.glyph_positions):
        if i.codepoint == 0: raise SystemExit(f'missing glyph for {text!r} in {font}')
        pen = SVGPathPen(gs, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); gs[order[i.codepoint]].draw(TransformPen(pen, (s, 0, 0, -s, x + p.x_offset * s, -p.y_offset * s))); d.append(pen.getCommands())
        x += p.x_advance * s + track
    return ' '.join(d), x - track
def svg(name, w, h, body, title='NEWA — The Living Heritage'):
    (OUT / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" role="img" aria-label="{title}">{body}</svg>\n')
NEWA_SCRIPT = '\U00011423\U0001143E\U00011430\U00011435\U00011445'  # नेवाः in Prachalit Nepal
wm, wmw = outline('NEWA', 'Eczar.ttf', 150, 700, 10); tag, tagw = outline('THE LIVING HERITAGE', 'NotoSans.ttf', 27, 500, 6.4)
nl, nlw = outline(NEWA_SCRIPT, 'NotoSansNewa.ttf', 92); dv, dvw = outline('नेवाः', 'Eczar.ttf', 92, 600)
pres, presw = outline('Presented by Jyapu Samaj, Lalitpur', 'NotoSans.ttf', 20, 400, 1)
at = lambda d, x, y, f, k=1: f'<path transform="translate({x:.1f} {y:.1f}) scale({k})" fill="{f}" d="{d}"/>'
for suf, wood, glow, ink, sub in [('', RED, GOLD, WOOD, RED), ('-light', IVORY, GOLD, IVORY, GOLD), ('-mono-black', '#000', '#000', '#000', '#000'), ('-mono-white', '#fff', '#fff', '#fff', '#fff')]:
    svg(f'mark{suf}.svg', 240, 240, mark(wood, glow))
    svg(f'logo-horizontal{suf}.svg', 280 + max(wmw, tagw) + 10, 240, mark(wood, glow) + at(wm, 270, 150, ink) + at(tag, 274, 200, sub))
    W = 720; svg(f'logo-primary{suf}.svg', W, 520, f'<g transform="translate({W/2-120} 6)">{mark(wood, glow)}</g>' + at(wm, (W - wmw) / 2, 388, ink) + at(tag, (W - tagw) / 2, 438, sub) + at(nl, W / 2 - nlw * .62 - 26, 508, ink, .62) + at(dv, W / 2 + 26, 508, ink, .62))
    svg(f'logo-secondary{suf}.svg', 240 + nlw + 60, 240, mark(wood, glow) + at(nl, 280, 150, ink))
# ---- icons
icon = lambda r: f'<rect width="240" height="240" rx="{r}" fill="{RED}"/><g transform="translate(36 34) scale(.70)">{mark(IVORY, GOLD, "#E7CFA5")}</g>'
svg('icon.svg', 240, 240, icon(46)); svg('icon-square.svg', 240, 240, icon(0))
# ---- patterns, drawn from window lattice and brick courses
(OUT / 'pattern-lattice.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path d="M0 0L48 48M48 0L0 48" stroke="{GOLD}" stroke-width="2.4" fill="none"/><path d="M24 15L33 24L24 33L15 24Z" fill="none" stroke="{GOLD}" stroke-width="1.6"/><circle cx="24" cy="24" r="2.4" fill="{GOLD}"/><circle cx="0" cy="24" r="3" fill="{GOLD}"/><circle cx="48" cy="24" r="3" fill="{GOLD}"/></svg>\n')
(OUT / 'pattern-brick.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="48" viewBox="0 0 96 48"><path d="M0 .75H96M0 24.75H96M24 1V24M72 25V48" stroke="#B96937" stroke-width="1.5" fill="none"/></svg>\n')
(OUT / 'frieze.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="24" viewBox="0 0 64 24"><path d="M0 1.5H64M0 22.5H64" stroke="{GOLD}" stroke-width="1.6"/><path d="M4 20 Q16 -4 28 20 M10 20 Q16 6 22 20" stroke="{GOLD}" stroke-width="1.6" fill="none"/><path d="M36 20 Q48 -4 60 20 M42 20 Q48 6 54 20" stroke="{GOLD}" stroke-width="1.6" fill="none"/><circle cx="32" cy="8" r="2.2" fill="{GOLD}"/><circle cx="0" cy="8" r="2.2" fill="{GOLD}"/><circle cx="64" cy="8" r="2.2" fill="{GOLD}"/></svg>\n')
# ---- path data shared with the app and the Android vector icon
(ROOT / 'src/design').mkdir(exist_ok=True)
(ROOT / 'src/design/mark.json').write_text(json.dumps(dict(_note='generated by tools/brand.py', crest=CREST, lintel=LINTEL, sill=SILL, jambs=JAMBS, wings=WINGS, frame=FRAME, lattice=LAT, diamond=DIAMOND, flame=FLAME,
    wordmark=dict(d=wm, w=round(wmw, 1)), tagline=dict(d=tag, w=round(tagw, 1)), newa=dict(d=nl, w=round(nlw, 1)), deva=dict(d=dv, w=round(dvw, 1))), indent=1) + '\n')
print('brand assets:', len(list(OUT.iterdir())), '- now run node scripts/brand-raster.mjs for the PNG icons')

# Android adaptive icon, from the same path data
RES = ROOT / 'android/app/src/main/res/drawable'
if RES.exists():
    vec = lambda body: f'<?xml version="1.0" encoding="utf-8"?>\n<!-- Generated by tools/brand.py -->\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n{body}</vector>\n'
    pa = lambda d, c, odd='': f'<path android:fillColor="{c}" {odd}android:pathData="{d}" />\n'; st = lambda d, c, w: f'<path android:strokeColor="{c}" android:strokeWidth="{w}" android:pathData="{d}" />\n'; EO = 'android:fillType="evenOdd" '
    art = lambda a, b, c: '<group android:translateX="24" android:translateY="25" android:scaleX=".25" android:scaleY=".25">\n' + pa(CREST, b) + pa(f'{LINTEL} {SILL} {JAMBS} {WINGS}', a) + pa(FRAME, a, EO) + (st(LAT, c, 3.6) if c else '') + st(DIAMOND, a, 5) + pa(FLAME, b, EO) + '</group>\n'
    (RES / 'ic_launcher_foreground.xml').write_text(vec(art(IVORY, GOLD, '#E7CFA5'))); (RES / 'ic_launcher_monochrome.xml').write_text(vec(art('#FFFFFF', '#FFFFFF', '')))
    (RES / 'ic_launcher_background.xml').write_text(vec(f'<path android:fillColor="{RED}" android:pathData="M0,0H108V108H0Z" />\n'))
