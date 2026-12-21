#!/usr/bin/env node
// Wikimedia Commons curation tool (licence-checked, provenance-recorded).
//
//   node scripts/media/commons.mjs find   <entityId> "<search terms>" [--cat "Category:Name"] [--limit 24]
//        → writes build/commons/<entityId>/candidates.json + contact-sheet.png (numbered thumbnails)
//   node scripts/media/commons.mjs cats   "<terms>"            → lists matching Commons categories
//   node scripts/media/commons.mjs select <entityId> <n|File:Title> [--role hero|gallery|story] [--caption "..."] [--domain key]
//          [--scene <story audioId>] [--location "Patan Durbar Square, Lalitpur"] [--evidence "why this file depicts the topic"]
//        → downloads the original, makes a 2560px master + 1600px/800px derivatives,
//          and appends a provenance record to research/staging/photos-<domain>.json
//
// Only these licences are accepted: CC0, public domain, CC BY, CC BY-SA (any version).
// NC, ND, GFDL-only, fair-use and unknown licences are rejected automatically.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'NewaHeritageKioskBuilder/1.0 (offline museum kiosk; media curation tool)';
const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const strip = h => String(h ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// Rate limits and "too busy" answers must surface as errors, never as an empty result set: an empty
// search would otherwise be mistaken for "nothing exists on Commons" and recorded as a gap.
async function api(params) {
  const u = new URL(API); Object.entries({ format: 'json', formatversion: 2, origin: '*', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(u, { headers: { 'user-agent': UA } });
    const wait = Math.min(120, +(r.headers.get('retry-after') ?? 0) || 3 * 2 ** attempt) * 1000;
    if (r.status === 429 || r.status >= 500) { console.error(`  API ${r.status}; waiting ${wait / 1000}s`); await new Promise(s => setTimeout(s, wait)); continue; }
    const j = await r.json().catch(() => null);
    if (!j) { await new Promise(s => setTimeout(s, wait)); continue; }
    if (j.error) {
      if (/maxlag|ratelimited|busy|timeout|internal/i.test(`${j.error.code} ${j.error.info}`)) { console.error(`  API ${j.error.code}; waiting ${wait / 1000}s`); await new Promise(s => setTimeout(s, wait)); continue; }
      throw new Error(`Commons API error ${j.error.code}: ${j.error.info}`);
    }
    return j;
  }
  throw new Error('Commons API unavailable (rate-limited); result NOT empty, retry later');
}

export function licenceOk(short = '', usage = '') {
  const s = `${short} ${usage}`.toLowerCase();
  if (/\bnc\b|non-?commercial|\bnd\b|no ?deriv|fair use|copyrighted|all rights/.test(s)) return { ok: false, kind: 'restricted' };
  if (/cc0|public domain|\bpd\b|pd-/.test(s)) return { ok: true, kind: 'public-domain/CC0', shareAlike: false, attribution: false };
  if (/cc[- ]by[- ]sa/.test(s)) return { ok: true, kind: 'CC BY-SA', shareAlike: true, attribution: true };
  if (/cc[- ]by/.test(s)) return { ok: true, kind: 'CC BY', shareAlike: false, attribution: true };
  return { ok: false, kind: 'unknown/unsupported' };
}

const info = p => {
  const ii = p.imageinfo?.[0]; if (!ii) return null;
  const m = ii.extmetadata ?? {};
  const lic = licenceOk(m.LicenseShortName?.value, m.UsageTerms?.value);
  return {
    title: p.title, pageUrl: ii.descriptionurl, url: ii.url, thumb: ii.thumburl, width: ii.width, height: ii.height, mime: ii.mime,
    licence: strip(m.LicenseShortName?.value), licenceUrl: m.LicenseUrl?.value ?? null, usageTerms: strip(m.UsageTerms?.value),
    artist: strip(m.Artist?.value) || null, credit: strip(m.Credit?.value) || null, attributionRequired: m.AttributionRequired?.value === 'true',
    description: strip(m.ImageDescription?.value).slice(0, 400), date: strip(m.DateTimeOriginal?.value) || null,
    categories: strip(m.Categories?.value).split('|').filter(Boolean).slice(0, 12), licenceCheck: lic,
  };
};
const IIPROP = { prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: 480 };

async function find() {
  const [id, q] = [args[1], args[2]]; const cat = flag('--cat'); const limit = +flag('--limit', 24);
  if (!id || (!q && !cat)) throw new Error('usage: find <entityId> "<terms>" [--cat "Category:X"]');
  const pages = [];
  if (cat) {
    const r = await api({ action: 'query', generator: 'categorymembers', gcmtitle: cat, gcmtype: 'file', gcmlimit: 50, ...IIPROP });
    pages.push(...(r.query?.pages ?? []));
  }
  if (q) {
    const r = await api({ action: 'query', generator: 'search', gsrnamespace: 6, gsrsearch: `${q} filetype:bitmap`, gsrlimit: 50, ...IIPROP });
    pages.push(...(r.query?.pages ?? []));
  }
  const seen = new Set(); const all = [];
  for (const p of pages) { const c = info(p); if (!c || seen.has(c.title)) continue; seen.add(c.title); all.push(c); }
  const usable = all.filter(c => c.licenceCheck.ok && /jpeg|png/.test(c.mime) && Math.min(c.width, c.height) >= 900);
  const rejected = all.length - usable.length;
  const cands = usable.slice(0, limit).map((c, i) => ({ n: i + 1, ...c }));
  const dir = path.join(ROOT, 'build/commons', id); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'candidates.json'), JSON.stringify({ id, query: q, category: cat, rejected, candidates: cands }, null, 2));
  await sheet(dir, cands, `${id} — ${q ?? ''} ${cat ?? ''}`);
  console.log(`${cands.length} licence-OK candidates (${rejected} rejected: licence, format or resolution).`);
  for (const c of cands) console.log(`  [${c.n}] ${c.title} | ${c.width}x${c.height} | ${c.licence} | ${c.artist ?? '?'}\n       ${c.description.slice(0, 160)}`);
  console.log(`Contact sheet: ${path.join(dir, 'contact-sheet.png')}`);
}

async function sheet(dir, cands, heading) {
  const { default: puppeteer } = await import('puppeteer-core');
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  try {
    const p = await b.newPage(); await p.setViewport({ width: 1600, height: 900 }); await p.setUserAgent(UA);
    const cells = cands.map(c => `<figure><img src="${c.thumb}"><figcaption><b>${c.n}</b> ${c.title.replace('File:', '').slice(0, 60)}</figcaption></figure>`).join('');
    await p.setContent(`<style>body{margin:8px;font:13px sans-serif;background:#111;color:#eee}h1{font-size:16px}div{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
      figure{margin:0;background:#222}img{width:100%;height:180px;object-fit:cover;display:block}figcaption{padding:3px;height:34px;overflow:hidden}b{background:#c33;padding:0 5px;font-size:15px}</style>
      <h1>${heading}</h1><div>${cells}</div>`, { waitUntil: 'networkidle0', timeout: 60000 });
    await p.screenshot({ path: path.join(dir, 'contact-sheet.png'), fullPage: true });
  } finally { await b.close(); }
}

async function cats() {
  const r = await api({ action: 'query', list: 'search', srnamespace: 14, srsearch: args[1], srlimit: 25 });
  for (const s of r.query?.search ?? []) console.log(`${s.title}  (${s.size} bytes page)`);
}

// One download at a time across all curation processes, paced, honouring Retry-After.
async function politeDownload(u) {
  const lock = path.join(ROOT, 'build/commons/.download-lock'); fs.mkdirSync(path.dirname(lock), { recursive: true });
  for (let i = 0; ; i++) { try { fs.mkdirSync(lock); break; } catch { if (i > 600) { fs.rmSync(lock, { recursive: true, force: true }); } await new Promise(z => setTimeout(z, 1000)); } }
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const r = await fetch(u, { headers: { 'user-agent': UA } });
      if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); await new Promise(z => setTimeout(z, 1500)); return b; }
      if (r.status !== 429 && r.status < 500) throw new Error(`download failed ${r.status}`);
      const wait = Math.min(900, +(r.headers.get('retry-after') ?? 30)) * 1000;
      console.log(`  rate-limited (${r.status}); waiting ${Math.round(wait / 1000)} s as the server asks…`);
      await new Promise(z => setTimeout(z, wait));
    }
    throw new Error('download failed after retries (rate limit)');
  } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}

async function select() {
  const [id, which] = [args[1], args[2]];
  const role = flag('--role', 'gallery'), caption = flag('--caption'), domain = flag('--domain', 'photo');
  const scene = flag('--scene'), location = flag('--location'), evidence = flag('--evidence');
  if (role === 'story' && !scene) throw new Error('--role story requires --scene <audioId>');
  let cand;
  if (/^\d+$/.test(which)) cand = JSON.parse(fs.readFileSync(path.join(ROOT, 'build/commons', id, 'candidates.json'))).candidates.find(c => c.n === +which);
  else { const r = await api({ action: 'query', titles: which.startsWith('File:') ? which : `File:${which}`, ...IIPROP }); cand = info(r.query.pages[0]); }
  if (!cand) throw new Error('candidate not found');
  if (!cand.licenceCheck.ok) throw new Error(`licence rejected: ${cand.licence}`);
  const slug = cand.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 52) + '-' + createHash('sha1').update(cand.title).digest('hex').slice(0, 6); // hash: distinct Commons files never share a file name
  const dir = path.join(ROOT, 'public/media/photos', id); fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(ROOT, 'build/commons', id, 'original' + path.extname(cand.url)); fs.mkdirSync(path.dirname(tmp), { recursive: true });
  // Wikimedia asks automated clients to fetch standard thumbnail sizes via the imageinfo API, not originals
  // (https://www.mediawiki.org/wiki/Common_thumbnail_sizes). 1920 px covers the 1080p kiosk.
  const step = cand.width >= 1920 ? 1920 : cand.width >= 1280 ? 1280 : 960;
  const ti = await api({ action: 'query', titles: cand.title, prop: 'imageinfo', iiprop: 'url', iiurlwidth: step });
  const dl = ti.query?.pages?.[0]?.imageinfo?.[0]?.thumburl; if (!dl) throw new Error('no thumbnail URL from imageinfo');
  fs.writeFileSync(tmp, await politeDownload(dl));
  cand.downloadedVariant = `${step}px standard thumbnail`;
  const files = {};
  for (const [k, w, q] of [['master', 1920, 84], ['large', 1600, 80], ['small', 800, 76]]) {
    const out = path.join(dir, `${slug}-${k}.jpg`);
    execFileSync('magick', [tmp, '-auto-orient', '-resize', `${w}x${w}>`, '-strip', '-interlace', 'Plane', '-quality', String(q), out]);
    files[k] = path.relative(path.join(ROOT, 'public'), out).split(path.sep).join('/');
  }
  const dims = execFileSync('magick', ['identify', '-format', '%w %h', path.join(ROOT, 'public', files.large)]).toString().split(' ').map(Number);
  const rec = {
    id: `photo-${id}-${slug}${role === 'story' ? `-scene-${String(scene).match(/(\d+)$/)?.[1] ?? scene}` : ''}`, entityId: id, role, caption: caption ?? cand.description.slice(0, 200), files, width: dims[0], height: dims[1],
    source: 'Wikimedia Commons', sourceTitle: cand.title, sourceUrl: cand.pageUrl, originalUrl: cand.url,
    creator: cand.artist, credit: cand.credit, licence: cand.licence, licenceUrl: cand.licenceUrl, licenceKind: cand.licenceCheck.kind,
    attributionRequired: cand.licenceCheck.attribution, shareAlike: cand.licenceCheck.shareAlike, dateTaken: cand.date,
    downloaded: new Date().toISOString().slice(0, 10), modifications: ['downloaded as Wikimedia standard-size thumbnail', 'resized', 'metadata stripped', 're-encoded JPEG'],
    scene: scene ?? null, location: location ?? null, identificationEvidence: evidence ?? null, curationNote: flag('--note'),
    kind: flag('--kind', 'photograph'), authenticity: flag('--kind') === 'artwork' ? 'reproduction-of-artwork' : 'authentic-photograph', curatedBy: `research agent (${domain})`,
  };
  const reg = path.join(ROOT, 'research/staging', `photos-${domain}.json`);
  const list = fs.existsSync(reg) ? JSON.parse(fs.readFileSync(reg)) : [];
  fs.writeFileSync(reg, JSON.stringify([...list.filter(x => x.id !== rec.id), rec], null, 2));
  fs.rmSync(tmp);
  console.log(`✓ ${rec.id} (${cand.licence}, ${cand.artist ?? 'unknown creator'}) → ${files.large}`);
}

const cmd = { find, cats, select }[args[0]];
if (!cmd) { console.log('commands: find | cats | select'); process.exit(2); }
cmd().catch(e => { console.error('✗', e.message); process.exit(1); });
