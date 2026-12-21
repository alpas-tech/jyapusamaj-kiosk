// Parametric SVG illustration engine.
// Each template draws a stylised scene; palette + feature callouts come from the researched entity.
// Output is always labelled as a generated artistic reconstruction (never archival material).
const W = 800, H = 600;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
};
const SKIN = '#b07a55', HAIR = '#1e1410', BRICK = '#9c3b26', WOOD = '#5a3520', GOLD = '#d4a536', STONE = '#9b9283', CREAM = '#f3e7cf', INK = '#2a1a12';

const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
/** Light-only palette colour for large environmental areas (fields, maps, ground). */
const light = (c, i, fb) => (c[i] && lum(c[i]) > 0.3 ? c[i] : fb);
// ---------- reusable parts ----------
function person(x, y, s = 1, o = {}) {
  const body = o.body ?? '#2b2b2b', border = o.border ?? '#a3221b', legs = o.legs ?? '#efe6d2';
  let g = `<g transform="translate(${x},${y}) scale(${s})">`;
  if (o.skirt) g += `<path d="M-26 0 L26 0 L34 96 L-34 96Z" fill="${body}"/><path d="M-34 88 L34 88 L34 96 L-34 96Z" fill="${border}"/>`;
  else g += `<rect x="-12" y="40" width="10" height="56" fill="${legs}"/><rect x="2" y="40" width="10" height="56" fill="${legs}"/>`;
  g += `<path d="M-20 -46 Q0 -54 20 -46 L24 ${o.skirt ? 6 : 44} L-24 ${o.skirt ? 6 : 44}Z" fill="${o.top ?? body}"/>`;
  if (o.sash) g += `<rect x="-24" y="-2" width="48" height="9" fill="${o.sash}"/>`;
  if (o.shawl) g += `<path d="M-22 -46 L18 -46 L-6 20 L-24 10Z" fill="${o.shawl}" opacity=".9"/>`;
  g += `<rect x="-5" y="-60" width="10" height="12" fill="${SKIN}"/><circle cx="0" cy="-74" r="16" fill="${o.mask ?? SKIN}"/>`;
  if (o.mask) g += `<circle cx="-6" cy="-77" r="3" fill="#fff"/><circle cx="6" cy="-77" r="3" fill="#fff"/><path d="M-8 -66 Q0 -60 8 -66" stroke="#fff" stroke-width="2" fill="none"/><path d="M-20 -80 Q-30 -100 -10 -94 Q0 -112 10 -94 Q30 -100 20 -80" fill="${o.maskHair ?? HAIR}"/>`;
  else g += `<path d="M-16 -78 Q0 -96 16 -78 Q10 -88 0 -88 Q-10 -88 -16 -78Z" fill="${HAIR}"/>`;
  if (o.cap) g += `<path d="M-15 -84 L15 -84 L12 -98 L-12 -96Z" fill="${o.cap}"/>`;
  if (o.arms !== false) g += `<path d="M-22 -40 L-34 ${o.armsUp ? -70 : 10}" stroke="${o.top ?? body}" stroke-width="9" stroke-linecap="round"/><path d="M22 -40 L34 ${o.armsUp ? -70 : 10}" stroke="${o.top ?? body}" stroke-width="9" stroke-linecap="round"/>`;
  return g + '</g>';
}
const tieredRoof = (cx, baseY, w, tiers, roof, strut) => {
  let g = '', y = baseY, ww = w;
  for (let i = 0; i < tiers; i++) {
    const h = 34, bodyH = 38;
    g += `<path d="M${cx - ww / 2} ${y} L${cx + ww / 2} ${y} L${cx + ww / 2 - 46} ${y - h} L${cx - ww / 2 + 46} ${y - h}Z" fill="${roof}"/>`;
    g += `<path d="M${cx - ww / 2} ${y} L${cx + ww / 2} ${y}" stroke="${shade(roof, .6)}" stroke-width="5"/>`;
    for (let k = -2; k <= 2; k++) g += `<line x1="${cx + k * (ww / 6)}" y1="${y + 2}" x2="${cx + k * (ww / 8)}" y2="${y + 30}" stroke="${strut}" stroke-width="5"/>`;
    if (i < tiers - 1) g += `<rect x="${cx - ww / 2 + 56}" y="${y - h - bodyH}" width="${ww - 112}" height="${bodyH}" fill="${BRICK}"/>`;
    y -= h + (i < tiers - 1 ? bodyH : 0); ww -= 90;
  }
  return { g, top: y };
};
const plinth = (cx, y, w, steps, col) => Array.from({ length: steps }, (_, i) =>
  `<rect x="${cx - w / 2 + i * 22}" y="${y - (i + 1) * 18}" width="${w - i * 44}" height="18" fill="${shade(col, 1 - i * .06)}" stroke="${shade(col, .7)}" stroke-width="1"/>`).join('');

// ---------- templates: return { body, anchors } ----------
const T = {
  'pagoda-temple': c => {
    const p = plinth(400, 540, 420, 4, c[2] ?? STONE);
    const walls = `<rect x="270" y="380" width="260" height="88" fill="${c[1] ?? BRICK}"/><rect x="372" y="404" width="56" height="64" fill="${WOOD}"/><path d="M360 404 Q400 380 440 404Z" fill="${GOLD}"/>`;
    const r = tieredRoof(400, 380, 400, 3, c[0] ?? '#6e3b22', WOOD);
    const fin = `<path d="M392 ${r.top} L408 ${r.top} L400 ${r.top - 44}Z" fill="${GOLD}"/><circle cx="400" cy="${r.top - 10}" r="9" fill="${GOLD}"/>`;
    return { body: p + walls + r.g + fin, anchors: [[400, r.top - 30], [250, 395], [300, 300], [400, 528], [400, 440], [480, 260]] };
  },
  'shikhara-temple': c => {
    const p = plinth(400, 550, 440, 3, c[1] ?? STONE);
    let g = p + `<rect x="250" y="400" width="300" height="96" fill="${c[0] ?? '#b9a88c'}"/>`;
    for (let i = 0; i < 5; i++) g += `<path d="M${262 + i * 58} 496 L${262 + i * 58} 440 Q${291 + i * 58} 410 ${320 + i * 58} 440 L${320 + i * 58} 496Z" fill="${shade(c[0] ?? '#b9a88c', .7)}"/>`;
    g += `<path d="M300 400 Q300 220 400 120 Q500 220 500 400Z" fill="${c[0] ?? '#b9a88c'}" stroke="${shade(c[0] ?? '#b9a88c', .7)}" stroke-width="3"/>`;
    for (const x of [262, 538]) g += `<path d="M${x - 22} 400 Q${x - 22} 330 ${x} 300 Q${x + 22} 330 ${x + 22} 400Z" fill="${shade(c[0] ?? '#b9a88c', .9)}"/><circle cx="${x}" cy="298" r="6" fill="${GOLD}"/>`;
    for (let y = 160; y < 400; y += 36) g += `<line x1="${400 - (y - 100) * .35}" y1="${y}" x2="${400 + (y - 100) * .35}" y2="${y}" stroke="${shade(c[0] ?? '#b9a88c', .75)}" stroke-width="2"/>`;
    g += `<circle cx="400" cy="112" r="12" fill="${GOLD}"/><path d="M394 100 L406 100 L400 70Z" fill="${GOLD}"/>`;
    return { body: g, anchors: [[400, 90], [400, 250], [262, 330], [320, 460], [400, 535], [538, 330]] };
  },
  'stupa': c => {
    let g = plinth(400, 560, 480, 3, c[1] ?? CREAM);
    g += `<path d="M220 506 A180 150 0 0 1 580 506Z" fill="${c[0] ?? '#f5f1e6'}" stroke="#d9d0bd" stroke-width="3"/>`;
    g += `<rect x="350" y="300" width="100" height="62" fill="${GOLD}"/><path d="M372 326 q10 -10 20 0 M408 326 q10 -10 20 0" stroke="${INK}" stroke-width="4" fill="none"/><path d="M398 336 q6 10 -2 14" stroke="${INK}" stroke-width="3" fill="none"/>`;
    for (let i = 0; i < 13; i++) g += `<rect x="${360 + i * 3}" y="${292 - i * 13}" width="${80 - i * 6}" height="10" fill="${shade(GOLD, 1 - i * .02)}"/>`;
    g += `<path d="M370 120 Q400 96 430 120Z" fill="${GOLD}"/><line x1="400" y1="120" x2="400" y2="80" stroke="${GOLD}" stroke-width="4"/>`;
    for (let i = 0; i < 5; i++) g += `<path d="M${400} ${130} L${150 + i * 120} ${500}" stroke="${['#2f6db5', '#f4f4f4', '#c8342b', '#2e8b57', '#e8c02c'][i]}" stroke-width="2" stroke-dasharray="10 6"/>`;
    return { body: g, anchors: [[400, 100], [400, 210], [400, 330], [300, 450], [400, 545]] };
  },
  'courtyard': c => {
    let g = `<rect x="80" y="230" width="640" height="300" fill="${c[1] ?? BRICK}"/>`;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) g += `<rect x="${110 + i * 88}" y="${262 + j * 110}" width="46" height="60" fill="${WOOD}"/><path d="M${110 + i * 88} ${262 + j * 110} l46 0 M${133 + i * 88} ${262 + j * 110} l0 60" stroke="${GOLD}" stroke-width="2"/>`;
    g += `<path d="M60 230 L740 230 L700 190 L100 190Z" fill="${c[0] ?? '#6e3b22'}"/><rect x="80" y="470" width="640" height="60" fill="${shade(c[1] ?? BRICK, .8)}"/><rect x="360" y="440" width="80" height="90" fill="${WOOD}"/>`;
    g += `<path d="M120 560 L680 560 L740 600 L60 600Z" fill="${c[2] ?? '#c9b89a'}"/>`;
    g += `<rect x="378" y="520" width="44" height="22" fill="${STONE}"/><path d="M382 520 A18 18 0 0 1 418 520Z" fill="#eee"/><rect x="396" y="486" width="8" height="18" fill="${GOLD}"/>`;
    return { body: g, anchors: [[400, 200], [133, 292], [400, 480], [400, 515], [600, 400]] };
  },
  'palace': c => {
    let g = plinth(400, 560, 700, 2, STONE) + `<rect x="70" y="300" width="660" height="224" fill="${c[1] ?? BRICK}"/>`;
    for (let i = 0; i < 9; i++) g += `<rect x="${96 + i * 72}" y="330" width="40" height="52" fill="${WOOD}"/><rect x="${96 + i * 72}" y="420" width="40" height="64" fill="${WOOD}"/><path d="M${96 + i * 72} 356 h40 M${116 + i * 72} 330 v52" stroke="${GOLD}" stroke-width="2"/>`;
    g += `<path d="M50 300 L750 300 L710 260 L90 260Z" fill="${c[0] ?? '#6e3b22'}"/>`;
    const r = tieredRoof(400, 260, 300, 2, c[0] ?? '#6e3b22', WOOD);
    g += r.g + `<path d="M392 ${r.top} L408 ${r.top} L400 ${r.top - 36}Z" fill="${GOLD}"/>`;
    g += `<rect x="370" y="440" width="60" height="84" fill="${shade(WOOD, .8)}"/><path d="M356 440 Q400 404 444 440Z" fill="${GOLD}"/>`;
    return { body: g, anchors: [[400, r.top - 20], [116, 356], [400, 470], [600, 280], [400, 548]] };
  },
  'water-spout': c => {
    let g = `<rect x="0" y="380" width="800" height="220" fill="${shade(c[1] ?? STONE, .8)}"/>`;
    for (let i = 0; i < 5; i++) g += `<rect x="${120 + i * 24}" y="${380 + i * 30}" width="${560 - i * 48}" height="30" fill="${shade(c[1] ?? STONE, .9 - i * .06)}"/>`;
    g += `<rect x="200" y="230" width="400" height="150" fill="${c[1] ?? STONE}" stroke="${shade(c[1] ?? STONE, .7)}" stroke-width="3"/>`;
    for (const x of [300, 400, 500]) g += `<path d="M${x - 24} 300 Q${x} 270 ${x + 24} 300 L${x + 14} 330 L${x - 14} 330Z" fill="${c[0] ?? '#b8862b'}"/><path d="M${x - 4} 330 Q${x + 8} 420 ${x - 2} 520" stroke="#7fb8d8" stroke-width="7" fill="none" opacity=".85"/><circle cx="${x}" cy="292" r="4" fill="${INK}"/>`;
    g += `<ellipse cx="400" cy="530" rx="140" ry="16" fill="#7fb8d8" opacity=".5"/><path d="M380 200 Q400 170 420 200 L420 230 L380 230Z" fill="${STONE}"/>`;
    return { body: g, anchors: [[300, 295], [400, 420], [250, 450], [400, 215], [500, 525]] };
  },
  'rest-house': c => {
    let g = plinth(400, 540, 560, 2, c[2] ?? BRICK) + `<rect x="140" y="320" width="520" height="184" fill="${shade(c[2] ?? BRICK, .55)}"/>`;
    for (let i = 0; i < 6; i++) g += `<rect x="${150 + i * 98}" y="330" width="16" height="174" fill="${c[1] ?? WOOD}"/><path d="M${142 + i * 98} 330 h32 l-6 14 h-20z" fill="${GOLD}"/>`;
    g += `<path d="M100 330 L700 330 L620 250 L180 250Z" fill="${c[0] ?? '#6e3b22'}"/><path d="M100 330 L700 330" stroke="${shade(c[0] ?? '#6e3b22', .6)}" stroke-width="6"/>`;
    g += person(300, 430, .7, { body: '#3a3a3a', cap: '#222' }) + person(500, 430, .7, { body: '#7a2a1a', skirt: true });
    return { body: g, anchors: [[400, 280], [158, 420], [400, 522], [300, 400]] };
  },
  'carved-window': c => {
    let g = `<rect x="160" y="80" width="480" height="440" fill="${c[1] ?? BRICK}"/><rect x="220" y="140" width="360" height="320" fill="${c[0] ?? WOOD}" stroke="${shade(c[0] ?? WOOD, .6)}" stroke-width="10"/>`;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) g += `<path d="M${245 + i * 28} ${165 + j * 28} l14 14 l-14 14 l-14 -14z" fill="none" stroke="${shade(c[0] ?? WOOD, 1.5)}" stroke-width="2.5"/>`;
    g += `<rect x="200" y="460" width="400" height="34" fill="${c[0] ?? WOOD}"/><rect x="200" y="106" width="400" height="34" fill="${c[0] ?? WOOD}"/>`;
    for (let i = 0; i < 8; i++) g += `<circle cx="${225 + i * 50}" cy="123" r="9" fill="${GOLD}"/>`;
    return { body: g, anchors: [[400, 300], [400, 123], [400, 477], [220, 300]] };
  },
  'drum': c => {
    const b = c[0] ?? '#7a3b1f', h = c[1] ?? '#e8dcc0';
    let g = `<ellipse cx="400" cy="520" rx="260" ry="20" fill="#000" opacity=".15"/>`;
    g += `<rect x="220" y="220" width="360" height="220" rx="16" fill="${b}"/><ellipse cx="220" cy="330" rx="44" ry="112" fill="${h}" stroke="${INK}" stroke-width="5"/><ellipse cx="580" cy="330" rx="44" ry="112" fill="${shade(h, .9)}" stroke="${INK}" stroke-width="5"/>`;
    for (let i = 0; i < 10; i++) g += `<line x1="${226}" y1="${228 + i * 22}" x2="${574}" y2="${238 + ((i + 3) % 10) * 22}" stroke="${c[2] ?? '#d8c7a0'}" stroke-width="3"/>`;
    g += `<path d="M300 220 Q400 120 500 220" stroke="${c[2] ?? '#d8c7a0'}" stroke-width="8" fill="none"/>`;
    g += `<line x1="640" y1="200" x2="590" y2="300" stroke="${WOOD}" stroke-width="10" stroke-linecap="round"/>`;
    return { body: g, anchors: [[220, 330], [400, 330], [580, 330], [400, 160], [620, 240]] };
  },
  'cymbals': c => {
    const m = c[0] ?? '#c9a23a';
    let g = `<ellipse cx="290" cy="330" rx="150" ry="150" fill="${m}"/><ellipse cx="290" cy="330" rx="40" ry="40" fill="${shade(m, .8)}"/>`;
    g += `<ellipse cx="520" cy="330" rx="150" ry="150" fill="${shade(m, .92)}"/><ellipse cx="520" cy="330" rx="40" ry="40" fill="${shade(m, .75)}"/>`;
    for (const x of [290, 520]) for (let r = 70; r < 150; r += 18) g += `<circle cx="${x}" cy="330" r="${r}" fill="none" stroke="${shade(m, 1.12)}" stroke-width="1.5"/>`;
    g += `<path d="M290 330 Q405 200 520 330" stroke="${c[1] ?? '#a3221b'}" stroke-width="6" fill="none"/>`;
    return { body: g, anchors: [[290, 330], [400, 250], [520, 420], [180, 260]] };
  },
  'wind-instrument': c => {
    const m = c[0] ?? '#c9a23a';
    let g = `<path d="M110 330 L620 300 L700 250 L720 380 L620 330 L110 342Z" fill="${m}" stroke="${shade(m, .6)}" stroke-width="3"/>`;
    for (let i = 0; i < 6; i++) g += `<circle cx="${220 + i * 50}" cy="${330 - i * 1.8}" r="7" fill="${INK}"/>`;
    g += `<rect x="150" y="320" width="30" height="30" fill="${c[1] ?? '#a3221b'}"/><rect x="560" y="300" width="22" height="40" fill="${c[1] ?? '#a3221b'}"/>`;
    return { body: g, anchors: [[130, 336], [320, 326], [700, 315], [565, 320]] };
  },
  'string-instrument': c => {
    const m = c[0] ?? WOOD;
    let g = `<ellipse cx="300" cy="360" rx="130" ry="110" fill="${m}"/><circle cx="300" cy="360" r="30" fill="${INK}"/><rect x="400" y="335" width="300" height="40" fill="${shade(m, .8)}"/>`;
    for (let i = 0; i < 4; i++) g += `<line x1="200" y1="${346 + i * 10}" x2="700" y2="${346 + i * 10}" stroke="#eee" stroke-width="1.5"/>`;
    return { body: g, anchors: [[300, 360], [550, 355], [690, 355]] };
  },
  'food-plate': c => {
    let g = `<ellipse cx="400" cy="340" rx="300" ry="210" fill="#3f6b2e"/><ellipse cx="400" cy="335" rx="282" ry="194" fill="#5b8c3e"/>`;
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g += `<line x1="${400 + Math.cos(a) * 80}" y1="${335 + Math.sin(a) * 55}" x2="${400 + Math.cos(a) * 270}" y2="${335 + Math.sin(a) * 186}" stroke="#46742f" stroke-width="2"/>`; }
    const pos = [[400, 300], [250, 260], [550, 260], [230, 400], [570, 400], [400, 440]];
    pos.forEach(([x, y], i) => {
      const col = c[i % c.length];
      g += i === 0 ? `<path d="M${x - 90} ${y + 30} Q${x} ${y - 70} ${x + 90} ${y + 30}Z" fill="${col}"/>${Array.from({ length: 30 }, (_, k) => `<ellipse cx="${x - 70 + (k * 37) % 140}" cy="${y + 20 - (k * 13) % 50}" rx="7" ry="3" fill="${shade(col, .85)}"/>`).join('')}`
        : `<ellipse cx="${x}" cy="${y}" rx="58" ry="36" fill="${col}"/><ellipse cx="${x - 14}" cy="${y - 8}" rx="18" ry="9" fill="${shade(col, 1.2)}" opacity=".6"/>`;
    });
    return { body: g, anchors: pos };
  },
  'food-item': c => {
    let g = `<ellipse cx="400" cy="420" rx="250" ry="90" fill="#3f6b2e"/><ellipse cx="400" cy="412" rx="232" ry="78" fill="#5b8c3e"/>`;
    g += `<path d="M260 410 Q300 230 400 190 Q500 230 540 410 Q400 450 260 410Z" fill="${c[0]}" stroke="${shade(c[0], .75)}" stroke-width="4"/>`;
    g += `<path d="M330 330 Q400 300 470 330" stroke="${shade(c[0], .8)}" stroke-width="4" fill="none"/><ellipse cx="370" cy="270" rx="24" ry="12" fill="#fff" opacity=".35"/>`;
    if (c[1]) g += `<ellipse cx="400" cy="300" rx="50" ry="22" fill="${c[1]}" opacity=".85"/>`;
    if (c[2]) for (let i = 0; i < 7; i++) g += `<circle cx="${210 + i * 64}" cy="${450 + (i % 2) * 14}" r="9" fill="${c[2]}"/>`;
    return { body: g, anchors: [[400, 220], [400, 300], [300, 400], [520, 450], [400, 430]] };
  },
  'drink': c => {
    let g = `<path d="M210 260 Q190 440 270 470 L350 470 Q430 440 410 260Z" fill="${c[1] ?? '#a0522d'}"/><ellipse cx="310" cy="260" rx="100" ry="24" fill="${shade(c[1] ?? '#a0522d', 1.2)}"/>`;
    g += `<path d="M470 400 Q460 470 520 480 L600 480 Q660 470 650 400Z" fill="${c[1] ?? '#a0522d'}"/><ellipse cx="560" cy="400" rx="90" ry="20" fill="${c[0] ?? '#f2ead8'}"/>`;
    g += `<path d="M380 290 Q470 300 540 392" stroke="${c[0] ?? '#f2ead8'}" stroke-width="10" fill="none" opacity=".85"/>`;
    return { body: g, anchors: [[310, 360], [560, 400], [460, 320]] };
  },
  'garment-female': c => {
    let g = person(400, 330, 2.4, { skirt: true, body: c[0] ?? '#1d1d1d', border: c[1] ?? '#a3221b', top: c[2] ?? c[0] ?? '#1d1d1d', shawl: c[3], sash: c[4] ?? c[1] });
    return { body: g, anchors: [[400, 545], [470, 300], [430, 240], [400, 345], [400, 150], [330, 420]] };
  },
  'garment-male': c => {
    let g = person(400, 320, 2.4, { body: c[0] ?? '#efe6d2', legs: c[1] ?? '#efe6d2', top: c[0] ?? '#efe6d2', cap: c[2] ?? '#2a2a2a', sash: c[3] ?? '#2a2a2a' });
    return { body: g, anchors: [[400, 96], [400, 220], [400, 330], [380, 480], [460, 260]] };
  },
  'ornament': c => {
    const m = c[0] ?? GOLD;
    let g = `<path d="M200 160 Q400 520 600 160" stroke="${m}" stroke-width="10" fill="none"/><path d="M240 160 Q400 440 560 160" stroke="${shade(m, .85)}" stroke-width="6" fill="none"/>`;
    for (let i = 0; i <= 10; i++) { const t = i / 10, x = (1 - t) ** 2 * 200 + 2 * (1 - t) * t * 400 + t * t * 600, y = (1 - t) ** 2 * 160 + 2 * (1 - t) * t * 520 + t * t * 160; g += `<circle cx="${x}" cy="${y}" r="13" fill="${c[1] ?? '#b3122b'}" stroke="${m}" stroke-width="4"/>`; }
    g += `<path d="M370 340 L430 340 L400 430Z" fill="${m}"/><circle cx="400" cy="372" r="12" fill="${c[2] ?? '#1f7a4a'}"/>`;
    return { body: g, anchors: [[400, 380], [250, 250], [550, 250], [400, 330]] };
  },
  'procession': c => {
    let g = `<rect x="0" y="470" width="800" height="130" fill="${shade(STONE, .8)}"/>`;
    for (let i = 0; i < 7; i++) g += person(90 + i * 105, 440, .8, { body: i % 2 ? (c[0] ?? '#a3221b') : '#efe6d2', top: i % 2 ? c[0] : '#efe6d2', cap: i % 2 ? null : '#222', skirt: i % 3 === 2, border: c[1] });
    g += `<line x1="510" y1="250" x2="510" y2="380" stroke="${WOOD}" stroke-width="5"/><path d="M450 270 Q510 210 570 270Z" fill="${c[1] ?? GOLD}"/>`;
    g += `<rect x="160" y="360" width="56" height="34" rx="8" fill="${WOOD}"/>`;
    return { body: g, anchors: [[510, 250], [188, 377], [300, 400], [700, 400]] };
  },
  'chariot': c => {
    let g = `<rect x="0" y="500" width="800" height="100" fill="${shade(STONE, .8)}"/>`;
    g += `<rect x="260" y="400" width="280" height="70" fill="${c[1] ?? WOOD}"/>`;
    for (const x of [300, 500]) g += `<circle cx="${x}" cy="490" r="44" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="490" r="10" fill="${INK}"/>`;
    g += `<rect x="330" y="330" width="140" height="70" fill="${c[0] ?? '#a3221b'}"/><path d="M320 330 L480 330 L400 300Z" fill="${GOLD}"/>`;
    g += `<path d="M350 300 L450 300 L410 70 L390 70Z" fill="${c[2] ?? '#2f6b3a'}"/>`;
    for (let y = 100; y < 300; y += 28) g += `<line x1="${400 - (y - 60) * .22}" y1="${y}" x2="${400 + (y - 60) * .22}" y2="${y}" stroke="${shade(c[2] ?? '#2f6b3a', 1.4)}" stroke-width="3"/>`;
    g += `<path d="M540 440 Q650 470 760 520" stroke="${WOOD}" stroke-width="12"/><circle cx="400" cy="62" r="10" fill="${GOLD}"/>`;
    g += person(680, 470, .55, { body: '#efe6d2', cap: '#222', armsUp: true }) + person(740, 495, .55, { body: '#efe6d2', cap: '#222', armsUp: true });
    return { body: g, anchors: [[400, 120], [400, 360], [300, 490], [650, 470], [400, 430]] };
  },
  'masked-dance': c => ({ body: `<rect x="0" y="480" width="800" height="120" fill="${shade(STONE, .8)}"/>` + person(400, 330, 2, { mask: c[0] ?? '#c0261d', maskHair: c[1] ?? '#1e1410', body: c[2] ?? '#7a1a12', top: c[2] ?? '#7a1a12', skirt: true, border: c[1] ?? GOLD, armsUp: true }), anchors: [[400, 180], [400, 120], [470, 200], [400, 480]] }),
  'dancers': c => ({ body: `<rect x="0" y="480" width="800" height="120" fill="${shade(STONE, .8)}"/>` + person(300, 340, 1.5, { skirt: true, body: c[0] ?? '#f2f2f2', border: c[1] ?? GOLD, armsUp: true }) + person(500, 340, 1.5, { skirt: true, body: c[0] ?? '#f2f2f2', border: c[1] ?? GOLD }) + `<path d="M285 210 L300 180 L315 210Z" fill="${GOLD}"/><path d="M485 210 L500 180 L515 210Z" fill="${GOLD}"/>`, anchors: [[300, 200], [300, 420], [500, 340], [500, 470]] }),
  'musicians': c => {
    let g = `<rect x="0" y="480" width="800" height="120" fill="${shade(STONE, .8)}"/>`;
    g += person(220, 380, 1.1, { body: '#efe6d2', cap: c[1] ?? '#222' }) + `<rect x="170" y="370" width="100" height="50" rx="10" fill="${c[0] ?? WOOD}"/><ellipse cx="170" cy="395" rx="10" ry="25" fill="#e8dcc0"/>`;
    g += person(400, 380, 1.1, { body: '#efe6d2', cap: c[1] ?? '#222' }) + `<circle cx="372" cy="360" r="20" fill="${GOLD}"/><circle cx="428" cy="360" r="20" fill="${GOLD}"/>`;
    g += person(580, 380, 1.1, { body: '#efe6d2', cap: c[1] ?? '#222' }) + `<path d="M560 340 L700 300" stroke="${GOLD}" stroke-width="8"/>`;
    return { body: g, anchors: [[220, 395], [400, 360], [640, 315], [400, 250]] };
  },
  'deity-shrine': c => {
    let g = plinth(400, 540, 360, 3, STONE) + `<rect x="270" y="250" width="260" height="236" fill="${c[1] ?? BRICK}"/>`;
    g += `<path d="M250 250 Q400 120 550 250Z" fill="${GOLD}"/><path d="M280 250 Q400 160 520 250Z" fill="${shade(GOLD, .8)}"/>`;
    g += `<rect x="330" y="300" width="140" height="186" fill="${INK}"/><ellipse cx="400" cy="420" rx="40" ry="56" fill="${c[0] ?? '#c0261d'}"/><circle cx="400" cy="352" r="22" fill="${c[0] ?? '#c0261d'}"/>`;
    for (let i = 0; i < 7; i++) g += `<circle cx="${290 + i * 37}" cy="236" r="6" fill="#f2c94c"/>`;
    return { body: g, anchors: [[400, 190], [400, 380], [400, 528], [290, 236]] };
  },
  'ritual-offering': c => {
    let g = `<ellipse cx="400" cy="400" rx="260" ry="100" fill="${c[0] ?? '#c9a23a'}"/><ellipse cx="400" cy="392" rx="240" ry="86" fill="${shade(c[0] ?? '#c9a23a', 1.12)}"/>`;
    g += `<path d="M380 280 L420 280 L412 390 L388 390Z" fill="${GOLD}"/><path d="M400 230 Q420 260 400 280 Q380 260 400 230Z" fill="#f6a623"/>`;
    for (let i = 0; i < 8; i++) g += `<circle cx="${250 + i * 43}" cy="${400 + (i % 2) * 20}" r="15" fill="${['#f39c12', '#e74c3c', '#f1c40f'][i % 3]}"/>`;
    g += `<ellipse cx="300" cy="360" rx="34" ry="14" fill="${c[1] ?? '#d0021b'}"/><ellipse cx="500" cy="360" rx="34" ry="14" fill="#f5f0e1"/>`;
    return { body: g, anchors: [[400, 250], [300, 360], [500, 360], [400, 440]] };
  },
  'fire-ritual': c => ({ body: `<rect x="250" y="400" width="300" height="80" fill="${BRICK}"/><path d="M280 400 Q320 260 360 400 Q400 220 440 400 Q480 280 520 400Z" fill="#f39c12"/><path d="M320 400 Q360 300 400 400 Q440 300 480 400Z" fill="#f1c40f"/>` + person(160, 440, .9, { body: c[0] ?? '#efe6d2' }) + person(640, 440, .9, { body: c[1] ?? '#a3221b', skirt: true }), anchors: [[400, 320], [400, 440], [160, 400]] }),
  'lamp': c => {
    let g = `<path d="M330 420 Q400 470 470 420 L460 400 L340 400Z" fill="${c[0] ?? GOLD}"/><rect x="384" y="420" width="32" height="90" fill="${c[0] ?? GOLD}"/><ellipse cx="400" cy="515" rx="70" ry="16" fill="${c[0] ?? GOLD}"/>`;
    g += `<path d="M400 300 Q430 360 400 400 Q370 360 400 300Z" fill="#f6a623"/><path d="M400 340 Q414 370 400 396 Q386 370 400 340Z" fill="#fff3b0"/>`;
    g += `<circle cx="400" cy="360" r="110" fill="url(#glow)"/>`;
    return { body: g, anchors: [[400, 340], [400, 420], [400, 510]] };
  },
  'rice-field': c => {
    let g = '';
    for (let i = 0; i < 5; i++) g += `<path d="M0 ${300 + i * 60} Q400 ${270 + i * 60} 800 ${300 + i * 60} L800 600 L0 600Z" fill="${shade(light(c, 0, '#6aa84f'), 1 - i * .08)}"/>`;
    for (let i = 0; i < 60; i++) g += `<path d="M${(i * 53) % 800} ${330 + (i * 37) % 250} l-5 -18 m5 18 l5 -18 m-5 18 l0 -20" stroke="${shade(light(c, 0, '#6aa84f'), .6)}" stroke-width="2"/>`;
    g += person(300, 430, .9, { body: light(c, 1, '#1d1d1d'), skirt: true, border: '#a3221b' }) + person(520, 450, .9, { body: '#efe6d2', cap: '#222' });
    return { body: g, anchors: [[400, 330], [300, 390], [520, 410], [150, 520]] };
  },
  'farming-tools': c => {
    let g = `<line x1="250" y1="140" x2="330" y2="470" stroke="${WOOD}" stroke-width="14" stroke-linecap="round"/><path d="M290 470 L380 450 L400 540 L310 560Z" fill="${c[0] ?? '#6b6b6b'}"/>`;
    g += `<line x1="520" y1="200" x2="520" y2="420" stroke="${WOOD}" stroke-width="12"/><path d="M520 200 Q620 160 640 260 Q600 210 530 230Z" fill="${c[0] ?? '#6b6b6b'}"/>`;
    g += `<path d="M120 480 Q140 400 220 420 L240 520 L130 530Z" fill="${c[1] ?? '#c9a26a'}"/>`;
    return { body: g, anchors: [[345, 505], [600, 220], [180, 480]] };
  },
  'harvest': c => {
    let g = `<rect x="0" y="420" width="800" height="180" fill="${light(c, 1, '#c9a26a')}"/>`;
    for (let i = 0; i < 6; i++) g += `<path d="M${100 + i * 120} 440 L${130 + i * 120} 300 L${160 + i * 120} 440Z" fill="${light(c, 0, '#d4a536')}"/><line x1="${110 + i * 120}" y1="400" x2="${150 + i * 120}" y2="400" stroke="${WOOD}" stroke-width="5"/>`;
    g += `<ellipse cx="400" cy="520" rx="80" ry="30" fill="${WOOD}"/><ellipse cx="400" cy="510" rx="70" ry="20" fill="${light(c, 0, '#d4a536')}"/>`;
    return { body: g, anchors: [[130, 360], [400, 510], [610, 380]] };
  },
  'script': (c, o) => {
    const txt = o.text || '';
    let g = `<rect x="110" y="120" width="580" height="360" rx="12" fill="${c[1] ?? CREAM}" stroke="${shade(c[1] ?? CREAM, .7)}" stroke-width="6"/>`;
    g += txt ? `<text x="400" y="330" text-anchor="middle" font-family="Noto Serif Devanagari, Noto Sans Devanagari, serif" font-size="${Math.min(120, 900 / Math.max(3, [...txt].length))}" fill="${c[0] ?? INK}">${esc(txt)}</text>`
      : Array.from({ length: 5 }, (_, i) => `<path d="M160 ${190 + i * 60} q60 -30 120 0 t120 0 t120 0 t100 0" stroke="${c[0] ?? INK}" stroke-width="6" fill="none"/>`).join('');
    g += `<line x1="140" y1="180" x2="660" y2="180" stroke="${c[0] ?? INK}" stroke-width="4" opacity=".3"/>`;
    return { body: g, anchors: [[400, 300], [400, 180], [650, 450]] };
  },
  'manuscript': c => {
    let g = '';
    for (let i = 0; i < 4; i++) g += `<rect x="${110 + i * 6}" y="${230 + i * 14}" width="580" height="90" rx="10" fill="${shade(c[0] ?? '#d9b87a', 1 - i * .06)}" stroke="${WOOD}" stroke-width="2"/>`;
    for (let k = 0; k < 3; k++) g += `<path d="M160 ${290 + k * 22} q40 -10 80 0 t80 0 t80 0 t80 0 t80 0 t60 0" stroke="${INK}" stroke-width="3" fill="none"/>`;
    g += `<circle cx="260" cy="320" r="8" fill="${WOOD}"/><circle cx="540" cy="320" r="8" fill="${WOOD}"/><rect x="100" y="380" width="600" height="26" fill="${c[1] ?? '#7a1a12'}"/>`;
    return { body: g, anchors: [[400, 300], [260, 320], [400, 393]] };
  },
  'calendar': c => {
    let g = `<circle cx="400" cy="320" r="220" fill="${light(c, 1, CREAM)}" stroke="${light(c, 0, BRICK)}" stroke-width="8"/>`;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g += `<line x1="400" y1="320" x2="${400 + Math.cos(a) * 220}" y2="${320 + Math.sin(a) * 220}" stroke="${light(c, 0, BRICK)}" stroke-width="2"/><circle cx="${400 + Math.cos(a + .26) * 170}" cy="${320 + Math.sin(a + .26) * 170}" r="${i % 2 ? 10 : 16}" fill="${i % 2 ? '#2a2a2a' : '#f5f0e1'}" stroke="${INK}" stroke-width="2"/>`; }
    g += `<circle cx="400" cy="320" r="60" fill="${light(c, 0, BRICK)}"/><circle cx="400" cy="320" r="30" fill="${GOLD}"/>`;
    return { body: g, anchors: [[400, 320], [400, 140], [570, 320]] };
  },
  'metal-craft': c => {
    let g = `<rect x="120" y="470" width="560" height="30" fill="${WOOD}"/><path d="M360 470 Q350 360 400 340 Q450 360 440 470Z" fill="${c[0] ?? '#c9933a'}"/><circle cx="400" cy="315" r="34" fill="${c[0] ?? '#c9933a'}"/><path d="M340 470 Q400 440 460 470Z" fill="${shade(c[0] ?? '#c9933a', .8)}"/>`;
    g += `<path d="M370 280 Q400 230 430 280" fill="${shade(c[0] ?? '#c9933a', 1.1)}"/><path d="M180 470 L200 400 L280 400 L300 470Z" fill="#555"/><path d="M200 400 Q240 360 280 400" fill="#f39c12"/>`;
    g += `<path d="M520 470 Q520 400 560 380 Q600 400 600 470Z" fill="${c[1] ?? '#b5651d'}"/>`;
    return { body: g, anchors: [[400, 360], [240, 420], [560, 420], [400, 260]] };
  },
  'wood-craft': c => {
    let g = `<rect x="300" y="80" width="200" height="440" fill="${c[0] ?? WOOD}"/>`;
    for (let i = 0; i < 6; i++) g += `<path d="M320 ${110 + i * 70} q80 -40 160 0 q-80 40 -160 0" fill="none" stroke="${shade(c[0] ?? WOOD, 1.6)}" stroke-width="4"/>`;
    g += `<ellipse cx="400" cy="300" rx="40" ry="70" fill="${shade(c[0] ?? WOOD, 1.3)}"/><circle cx="400" cy="220" r="26" fill="${shade(c[0] ?? WOOD, 1.3)}"/>`;
    g += `<line x1="560" y1="380" x2="640" y2="300" stroke="#888" stroke-width="8"/><rect x="620" y="270" width="40" height="40" fill="${WOOD}"/>`;
    return { body: g, anchors: [[400, 250], [400, 450], [600, 330]] };
  },
  'painting': c => {
    let g = `<rect x="200" y="80" width="400" height="460" fill="${c[1] ?? '#7a1a12'}"/><rect x="230" y="110" width="340" height="400" fill="${c[0] ?? '#1f3b70'}"/>`;
    g += `<circle cx="400" cy="300" r="140" fill="none" stroke="${GOLD}" stroke-width="6"/><rect x="310" y="210" width="180" height="180" fill="none" stroke="${GOLD}" stroke-width="4" transform="rotate(45 400 300)"/><circle cx="400" cy="300" r="56" fill="${c[2] ?? '#c0261d'}"/><circle cx="400" cy="300" r="22" fill="${GOLD}"/>`;
    return { body: g, anchors: [[400, 300], [400, 160], [230, 500]] };
  },
  'pottery': c => {
    let g = `<ellipse cx="300" cy="470" rx="120" ry="26" fill="#555"/><path d="M240 460 Q220 360 270 330 L330 330 Q380 360 360 460Z" fill="${c[0] ?? '#a0522d'}"/>`;
    for (const [x, s] of [[520, 1], [620, .8], [570, .6]]) g += `<path d="M${x - 50 * s} 500 Q${x - 70 * s} ${500 - 110 * s} ${x - 20 * s} ${500 - 130 * s} L${x + 20 * s} ${500 - 130 * s} Q${x + 70 * s} ${500 - 110 * s} ${x + 50 * s} 500Z" fill="${shade(c[0] ?? '#a0522d', .9 + s * .1)}"/>`;
    return { body: g, anchors: [[300, 380], [300, 470], [560, 420]] };
  },
  'textile': c => {
    let g = `<rect x="160" y="120" width="20" height="400" fill="${WOOD}"/><rect x="620" y="120" width="20" height="400" fill="${WOOD}"/><rect x="160" y="120" width="480" height="20" fill="${WOOD}"/>`;
    for (let i = 0; i < 12; i++) g += `<rect x="190" y="${150 + i * 28}" width="420" height="28" fill="${c[i % c.length]}"/>`;
    for (let i = 0; i < 30; i++) g += `<line x1="${195 + i * 14}" y1="150" x2="${195 + i * 14}" y2="486" stroke="#000" stroke-width=".5" opacity=".25"/>`;
    return { body: g, anchors: [[400, 300], [170, 300], [400, 480]] };
  },
  'community-gathering': c => {
    let g = `<rect x="0" y="460" width="800" height="140" fill="${light(c, 1, '#c9b89a')}"/>`;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) g += person(110 + i * 115 + r * 50, 400 + r * 70, .62, { body: (i + r) % 2 ? (light(c, 0, '#7a1a12')) : '#efe6d2', cap: (i + r) % 2 ? null : '#222', skirt: (i + r) % 2 === 1, arms: false }) + `<ellipse cx="${110 + i * 115 + r * 50}" cy="${470 + r * 70}" rx="26" ry="8" fill="#5b8c3e"/>`;
    return { body: g, anchors: [[400, 360], [160, 470], [640, 540]] };
  },
  'map': c => {
    let g = `<path d="M120 150 Q400 60 680 150 Q760 320 680 470 Q400 560 120 470 Q40 320 120 150Z" fill="${light(c, 0, '#cfe0b4')}" stroke="${shade(light(c, 0, '#cfe0b4'), .6)}" stroke-width="4"/>`;
    g += `<path d="M150 280 Q400 330 650 260" stroke="#7fb8d8" stroke-width="6" fill="none"/>`;
    for (const [x, y, n] of [[330, 250, 'Kathmandu'], [360, 360, 'Lalitpur'], [560, 290, 'Bhaktapur']]) g += `<circle cx="${x}" cy="${y}" r="${n === 'Lalitpur' ? 16 : 10}" fill="${n === 'Lalitpur' ? (light(c, 1, BRICK)) : INK}"/><text x="${x}" y="${y + 38}" text-anchor="middle" font-family="Noto Sans, sans-serif" font-size="22" fill="${INK}">${n}</text>`;
    return { body: g, anchors: [[360, 360], [330, 250], [560, 290]] };
  },
  'timeline': c => {
    let g = `<line x1="80" y1="320" x2="720" y2="320" stroke="${c[0] ?? BRICK}" stroke-width="8"/>`;
    for (let i = 0; i < 6; i++) g += `<circle cx="${110 + i * 116}" cy="320" r="${i % 2 ? 14 : 20}" fill="${i % 2 ? GOLD : (c[0] ?? BRICK)}"/><rect x="${80 + i * 116}" y="${i % 2 ? 350 : 220}" width="60" height="60" fill="${c[1] ?? CREAM}" stroke="${INK}" stroke-width="2"/>`;
    return { body: g, anchors: [[110, 320], [400, 320], [690, 320]] };
  },
  'storyteller': c => ({ body: `<rect x="0" y="470" width="800" height="130" fill="${light(c, 1, '#c9b89a')}"/>` + person(400, 380, 1.3, { body: light(c, 0, '#efe6d2'), cap: '#222', armsUp: true }) + person(220, 450, .6, { body: '#7a1a12', skirt: true, arms: false }) + person(580, 450, .6, { body: '#2a4a7a', arms: false }) + person(300, 480, .5, { body: '#1d1d1d', skirt: true, border: '#a3221b', arms: false }), anchors: [[400, 260], [220, 400], [580, 400]] }),
  'mountain-valley': c => {
    let g = `<path d="M0 300 L120 140 L220 260 L340 90 L460 240 L560 120 L680 250 L800 160 L800 600 L0 600Z" fill="${light(c, 0, '#8fa3bf')}"/>`;
    g += `<path d="M300 140 L340 90 L380 140Z M520 170 L560 120 L600 170Z M90 180 L120 140 L150 180Z" fill="#fff"/>`;
    g += `<path d="M0 380 Q400 300 800 380 L800 600 L0 600Z" fill="${light(c, 1, '#6aa84f')}"/>`;
    const r = tieredRoof(400, 450, 160, 2, '#6e3b22', WOOD);
    g += `<rect x="350" y="450" width="100" height="40" fill="${BRICK}"/>` + r.g;
    return { body: g, anchors: [[340, 120], [400, 420], [150, 450]] };
  },
};

export const TEMPLATES = Object.keys(T);

// Where a named part really is in each drawing. A feature gets a numbered point only when its wording matches a part;
// otherwise it is listed without a point, because a point on the wrong place would teach something false.
const PARTS = {
  'pagoda-temple': [[/pinnacle|finial|gajur|spire/i, 400, 190], [/strut|tunal|tuda/i, 482, 330], [/roof|tier|tile/i, 300, 300], [/plinth|step|platform|base/i, 400, 528], [/shrine|sanctum|door|brick|wall|core/i, 400, 440]],
  'shikhara-temple': [[/pinnacle|finial|gajur/i, 400, 90], [/shikhara|tower|spire|curv/i, 400, 230], [/pavilion|chhatri|kiosk/i, 262, 330], [/beam|frieze|pillar|column|colonnade|mahabharata|ramayana|panel|terracotta/i, 400, 415], [/plinth|platform|step|base/i, 400, 520]],
  'stupa': [[/finial|umbrella|spire|pinnacle|parasol|gajur/i, 400, 110], [/eye|harmika/i, 400, 210], [/dome|drum|mound|hemispher/i, 400, 330], [/plinth|base|platform|lotus|step/i, 400, 520]],
  'drum': [[/strap|belt|hung|shoulder/i, 400, 165], [/left (skin|head)|bass head/i, 220, 330], [/right (skin|head)|treble head/i, 580, 330], [/skin|head|face|paste/i, 220, 330], [/body|shell|wood|barrel|cylind|clay|brass/i, 400, 330], [/stick|cane/i, 620, 240]],
};
/**
 * @param {object} p { template, palette, features, caption, title, text, id, mode: 'full'|'scene' }
 * @returns {{svg:string, hotspots:{x:number,y:number,label:string}[]}}
 */
export function illustrate(p) {
  const fn = T[p.template] ?? T['storyteller'];
  const palette = (p.palette?.length ? p.palette : ['#9c3b26', '#d4a536', '#5a3520']).map(h => /^#[0-9a-f]{6}$/i.test(h) ? h : '#9c3b26');
  const { body } = fn(palette, { text: p.text });
  const known = PARTS[p.template] ?? []; const used = new Set();
  const all = (p.features ?? []).map(label => { const m = known.findIndex(([re], i) => !used.has(i) && re.test(label)); if (m < 0) return { label }; used.add(m); return { x: known[m][1], y: known[m][2], label }; });
  const pts = all.filter(q => q.x !== undefined);
  // Separate overlapping markers (min 64px apart), keeping them inside the frame.
  for (let it = 0; it < 40; it++) for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
    const dx = pts[b].x - pts[a].x, dy = pts[b].y - pts[a].y, d = Math.hypot(dx, dy) || 1;
    if (d < 64) { const push = (64 - d) / 2, ux = d === 1 ? 1 : dx / d, uy = d === 1 ? 0 : dy / d; pts[a].x -= ux * push; pts[a].y -= uy * push; pts[b].x += ux * push; pts[b].y += uy * push; }
  }
  const hotspots = all.map(({ x, y, label }) => x === undefined ? { x: null, y: null, label } : { x: Math.min(W - 30, Math.max(30, x)) / W, y: Math.min(H - 30, Math.max(30, y)) / H, label });
  const bg0 = shade(palette[0], .25), bg1 = shade(palette[1] ?? palette[0], .45);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.caption || p.title)} (generated artistic reconstruction)">
<title>${esc(p.title)} — generated artistic reconstruction</title>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CREAM}"/><stop offset="1" stop-color="#e8d6b4"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
<pattern id="lattice" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M14 0 L28 14 L14 28 L0 14Z" fill="none" stroke="${bg0}" stroke-opacity=".07" stroke-width="2"/></pattern>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${W}" height="${H}" fill="url(#lattice)"/>
<circle cx="680" cy="110" r="60" fill="${bg1}" opacity=".12"/>
${body}
<rect x="0" y="${H - 6}" width="${W}" height="6" fill="${palette[0]}"/>
</svg>`;
  return { svg, hotspots };
}
