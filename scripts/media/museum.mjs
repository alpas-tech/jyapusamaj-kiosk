#!/usr/bin/env node
// Museum open-access curation: Art Institute of Chicago (public-domain works, CC0 images via IIIF), the
// Cleveland Museum of Art (CC0 open access) and the Metropolitan Museum of Art (isPublicDomain objects only,
// CC0; `--met-max N` caps object lookups, default 60; `--met-geo Nepal` filters by geography; `--no-met` skips it). No API keys. Only objects whose origin is Nepal / the Kathmandu Valley
// and whose image is public domain / CC0 are offered.
//   node scripts/media/museum.mjs find <entityId> "<terms>"             → build/museum/<entityId>/candidates.json + contact-sheet.png
//   node scripts/media/museum.mjs select <entityId> <n> --role hero|gallery|story [--scene <audioId>] --caption "…"
//        --evidence "…" --kind artwork|object [--domain museum] [--note "…"] [--entity <entityId> when <src> is a survey list]
// Records go to research/staging/photos-<domain>.json in the same format as the Commons tool, so photos:register
// treats them identically (kind artwork/object: credited as such, never depth-animated).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const UA = 'NewaHeritageKioskBuilder/1.0 (offline museum kiosk; media curation tool)';
const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const ORIGIN = /nepal|kathmandu|patan|lalitpur|bhaktapur|newar/i;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, json = true) {
  for (let a = 0; a < 5; a++) {
    const r = await fetch(url, { headers: { 'user-agent': UA, 'AIC-User-Agent': UA } });
    if (r.status === 429 || r.status >= 500) { const w = Math.min(120, +(r.headers.get('retry-after') ?? 0) || 5 * 2 ** a); console.error(`  ${r.status}; waiting ${w}s`); await sleep(w * 1000); continue; }
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return json ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error(`unavailable (rate-limited): ${url}`);
}

const PAGES = +flag('--pages', 1);
async function aic(q) {
  const fields = 'id,title,place_of_origin,date_display,image_id,artist_display,medium_display,is_public_domain,thumbnail,credit_line,main_reference_number';
  const data = [];
  for (let p = 1; p <= PAGES; p++) {
    const j = await get(`https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(q)}&limit=100&page=${p}&fields=${fields}`);
    data.push(...(j.data ?? [])); if ((j.data ?? []).length < 100) break; await sleep(1000);
  }
  return data.filter(x => x.is_public_domain && x.image_id && ORIGIN.test(`${x.place_of_origin} ${x.artist_display}`)).map(x => ({
    museum: 'Art Institute of Chicago', objectId: x.id, title: x.title, origin: x.place_of_origin, date: x.date_display, medium: x.medium_display,
    creator: (x.artist_display ?? '').split('\n')[0] || null, width: x.thumbnail?.width ?? null, height: x.thumbnail?.height ?? null,
    pageUrl: `https://www.artic.edu/artworks/${x.id}`, image: `https://www.artic.edu/iiif/2/${x.image_id}/full/1686,/0/default.jpg`,
    preview: `https://www.artic.edu/iiif/2/${x.image_id}/full/400,/0/default.jpg`, licence: 'CC0 1.0 (public-domain work, AIC open access)',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', credit: x.credit_line, accession: x.main_reference_number,
  }));
}
async function cma(q) {
  const data = [];
  for (let p = 0; p < PAGES; p++) {
    const j = await get(`https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(q)}&cc0=1&has_image=1&limit=100&skip=${p * 100}`);
    data.push(...(j.data ?? [])); if ((j.data ?? []).length < 100) break; await sleep(1000);
  }
  return data.filter(x => x.share_license_status === 'CC0' && x.images?.web?.url && ORIGIN.test(`${(x.culture ?? []).join(' ')} ${x.title}`)).map(x => ({
    museum: 'Cleveland Museum of Art', objectId: x.id, title: x.title, origin: (x.culture ?? []).join('; '), date: x.creation_date, medium: x.technique,
    creator: x.creators?.[0]?.description ?? null, width: +(x.images.print?.width ?? x.images.web.width), height: +(x.images.print?.height ?? x.images.web.height),
    pageUrl: x.url, image: x.images.print?.url ?? x.images.web.url, preview: x.images.web.url, licence: 'CC0 1.0 (CMA open access)',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', credit: x.creditline, accession: x.accession_number,
  }));
}

// Metropolitan Museum of Art open access (no key). Only isPublicDomain objects (Met Open Access = CC0) whose
// culture/country/geography names Nepal or the Kathmandu Valley. One request at a time; --met-max caps object lookups.
async function met(q) {
  // v1/search was retired on 2026-10-01; v1.1/search is paginated (offset, limit). --met-geo Nepal narrows by geography.
  const max = +flag('--met-max', 60), geo = flag('--met-geo'); const ids = [];
  for (let off = 0; ids.length < max; off += 100) {
    const s = await get(`https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&q=${encodeURIComponent(q)}${geo ? `&geoLocation=${encodeURIComponent(geo)}` : ''}&limit=100&offset=${off}`);
    ids.push(...(s.objectIDs ?? [])); if ((s.objectIDs ?? []).length < 100) break; await sleep(1000);
  }
  ids.splice(max); const out = [];
  for (const oid of ids) {
    let x; try { x = await get(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${oid}`); } catch { continue; } finally { await sleep(400); }
    const where = [x.culture, x.country, x.region, x.subregion, x.city, x.locale, x.geographyType].filter(Boolean).join('; ');
    if (!x.isPublicDomain || !x.primaryImage || !ORIGIN.test(`${where} ${x.title}`)) continue;
    out.push({
      museum: 'The Metropolitan Museum of Art', objectId: x.objectID, title: x.title, origin: where, date: x.objectDate, medium: x.medium,
      creator: x.artistDisplayName || null, width: null, height: null, pageUrl: x.objectURL, image: x.primaryImage,
      preview: x.primaryImageSmall || x.primaryImage, licence: 'CC0 1.0 (public-domain work, The Met Open Access)',
      licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', credit: x.creditLine, accession: x.accessionNumber,
    });
  }
  return out;
}

async function find() {
  const [id, q] = [args[1], args[2]]; if (!id || !q) throw new Error('find <entityId> "<terms>"');
  const dir = path.join(ROOT, 'build/museum', id); fs.mkdirSync(dir, { recursive: true });
  const seen = new Set();
  const all = [...await aic(q), ...await cma(q), ...(args.includes('--no-met') ? [] : await met(q))].filter(c => !seen.has(c.pageUrl) && seen.add(c.pageUrl)).map((c, i) => ({ n: i + 1, ...c }));
  fs.writeFileSync(path.join(dir, 'candidates.json'), JSON.stringify({ id, query: q, candidates: all }, null, 2));
  // contact sheet of numbered previews (downloaded data is untrusted: only decoded as images by ImageMagick)
  // optional: --sheet a-b limits which candidates get previews (default first 40); one sheet per 40
  const [a, b] = (flag('--sheet', '1-40')).split('-').map(Number);
  const pick = all.filter(c => c.n >= a && c.n <= b);
  for (let s0 = 0; s0 < pick.length; s0 += 40) {
    const tiles = [];
    for (const c of pick.slice(s0, s0 + 40)) {
      const f = path.join(dir, `p${c.n}.jpg`);
      try { if (!fs.existsSync(f)) { fs.writeFileSync(f, await get(c.preview, false)); await sleep(300); } tiles.push(f); } catch { /* skip */ }
    }
    const name = s0 === 0 && a === 1 ? 'contact-sheet.png' : `contact-sheet-${pick[s0].n}.png`;
    if (tiles.length) execFileSync('magick', ['montage', '-font', path.join(ROOT, 'public/fonts/NotoSans.ttf'), '-pointsize', '18', ...tiles.flatMap(f => ['-label', `${path.basename(f, '.jpg').slice(1)}`, f]), '-tile', '8x', '-geometry', '220x220+4+4', path.join(dir, name)]);
  }
  for (const c of all) console.log(`[${c.n}] ${c.title.slice(0, 70)} | ${c.origin} | ${c.date} | ${c.museum} ${c.accession ?? ''}`);
  console.log(`${all.length} public-domain candidates from Nepal/Kathmandu Valley. Contact sheet: build/museum/${id}/contact-sheet.png`);
}

async function select() {
  const [src, n] = [args[1], +args[2]];
  const id = flag('--entity', src); // candidates may come from a survey list (e.g. survey-nepal) and go to any entity
  const role = flag('--role', 'gallery'), scene = flag('--scene'), kind = flag('--kind', 'object'), domain = flag('--domain', 'museum');
  if (!['artwork', 'object'].includes(kind)) throw new Error('--kind artwork|object');
  if (role === 'story' && !scene) throw new Error('--role story requires --scene');
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'build/museum', src, 'candidates.json'))).candidates.find(x => x.n === n);
  if (!c) throw new Error('candidate not found');
  const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44) + '-' + createHash('sha1').update(c.pageUrl).digest('hex').slice(0, 6);
  const dir = path.join(ROOT, 'public/media/photos', id); fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(ROOT, 'build/museum', src, `orig-${n}.jpg`);
  fs.writeFileSync(tmp, await get(c.image, false));
  const files = {};
  for (const [k, w, q] of [['master', 1920, 86], ['large', 1600, 82], ['small', 800, 78]]) {
    const out = path.join(dir, `${slug}-${k}.jpg`);
    execFileSync('magick', [tmp, '-auto-orient', '-resize', `${w}x${w}>`, '-strip', '-interlace', 'Plane', '-quality', String(q), out]);
    files[k] = path.relative(path.join(ROOT, 'public'), out).split(path.sep).join('/');
  }
  const [w, h] = execFileSync('magick', ['identify', '-format', '%w %h', path.join(ROOT, 'public', files.large)]).toString().split(' ').map(Number);
  const rec = {
    id: `photo-${id}-${slug}${role === 'story' ? `-scene-${String(scene).match(/(\d+)$/)?.[1] ?? scene}` : ''}`, entityId: id, role,
    caption: flag('--caption') ?? `${c.title}, ${c.origin}, ${c.date}; ${c.museum}`, files, width: w, height: h,
    source: c.museum, sourceTitle: `${c.title} (${c.accession ?? c.objectId})`, sourceUrl: c.pageUrl, originalUrl: c.image,
    creator: c.creator ?? `Unknown artist (${c.origin})`, credit: c.credit ?? null, licence: c.licence, licenceUrl: c.licenceUrl, licenceKind: 'public-domain/CC0',
    attributionRequired: false, shareAlike: false, dateTaken: null, objectDate: c.date, medium: c.medium,
    downloaded: new Date().toISOString().slice(0, 10), modifications: ['museum open-access image', 'resized', 'metadata stripped', 're-encoded JPEG'],
    scene: scene ?? null, location: `${c.museum} (object from ${c.origin})`, identificationEvidence: flag('--evidence'), curationNote: flag('--note'),
    kind, authenticity: kind === 'artwork' ? 'reproduction-of-artwork' : 'museum-object-photograph', curatedBy: `research agent (${domain})`,
  };
  const reg = path.join(ROOT, 'research/staging', `photos-${domain}.json`);
  const list = fs.existsSync(reg) ? JSON.parse(fs.readFileSync(reg)) : [];
  fs.writeFileSync(reg, JSON.stringify([...list.filter(x => x.id !== rec.id), rec], null, 2));
  fs.rmSync(tmp);
  console.log(`✓ ${rec.id} (${c.museum}, ${c.licence}) → ${files.large}`);
}

// Wellcome Collection (public catalogue API + IIIF; only PDM / CC0 / CC BY images):
//   node scripts/media/museum.mjs wellcome <imageId> --entity <id> --kind photograph|artwork|object --caption "…" --evidence "…" [--role gallery] [--no-depth]
async function wellcome() {
  const imageId = args[1]; const id = flag('--entity'); const role = flag('--role', 'gallery'), kind = flag('--kind', 'photograph'), domain = flag('--domain', 'museum');
  if (!id) throw new Error('--entity required');
  const img = await get(`https://api.wellcomecollection.org/catalogue/v2/images/${imageId}`);
  const loc = img.locations[0]; const lic = loc.license?.id;
  const LIC = { pdm: ['Public Domain Mark 1.0', 'https://creativecommons.org/publicdomain/mark/1.0/', 'public-domain/CC0', false], 'cc-0': ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/', 'public-domain/CC0', false], 'cc-by': ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/', 'CC BY', true] }[lic];
  if (!LIC) throw new Error(`licence ${lic} not accepted`);
  const work = await get(`https://api.wellcomecollection.org/catalogue/v2/works/${img.source.id}?include=contributors,production,notes`);
  const base = loc.url.replace(/\/info\.json$/, '');
  const c = { title: work.title, pageUrl: `https://wellcomecollection.org/works/${work.id}`, image: `${base}/full/1920,/0/default.jpg` };
  const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44) + '-' + createHash('sha1').update(c.pageUrl).digest('hex').slice(0, 6);
  const dir = path.join(ROOT, 'public/media/photos', id); fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(ROOT, 'build/museum', `wellcome-${imageId}.jpg`); fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, await get(c.image, false));
  const files = {};
  for (const [k, w, q] of [['master', 1920, 86], ['large', 1600, 82], ['small', 800, 78]]) {
    const out = path.join(dir, `${slug}-${k}.jpg`);
    execFileSync('magick', [tmp, '-auto-orient', '-resize', `${w}x${w}>`, '-strip', '-interlace', 'Plane', '-quality', String(q), out]);
    files[k] = path.relative(path.join(ROOT, 'public'), out).split(path.sep).join('/');
  }
  const [w, h] = execFileSync('magick', ['identify', '-format', '%w %h', path.join(ROOT, 'public', files.large)]).toString().split(' ').map(Number);
  const creator = work.contributors?.map(x => x.agent.label).join('; ') || null;
  const rec = {
    id: `photo-${id}-${slug}`, entityId: id, role, caption: flag('--caption'), files, width: w, height: h,
    source: 'Wellcome Collection', sourceTitle: `${work.title} (${work.notes?.find(n => /Reference$/.test(n.noteType.label))?.contents?.[0] ?? work.id})`, sourceUrl: c.pageUrl, originalUrl: c.image,
    creator: creator ? creator.replace(/,\s*(\d{4})-(\d{4})\.?$/, ' ($1–$2)') : null, credit: 'Wellcome Collection', licence: LIC[0], licenceUrl: LIC[1], licenceKind: LIC[2],
    attributionRequired: LIC[3], shareAlike: false, dateTaken: null, objectDate: work.production?.map(p => p.label).join('; ') || null,
    downloaded: new Date().toISOString().slice(0, 10), modifications: ['resized', 'metadata stripped', 're-encoded JPEG'],
    scene: null, location: 'Wellcome Collection, London', identificationEvidence: flag('--evidence'), curationNote: flag('--note'),
    kind, noDepth: args.includes('--no-depth') || kind !== 'photograph', authenticity: kind === 'artwork' ? 'reproduction-of-artwork' : kind === 'object' ? 'museum-object-photograph' : 'authentic-historical-photograph',
    curatedBy: `research agent (${domain})`,
  };
  const reg = path.join(ROOT, 'research/staging', `photos-${domain}.json`);
  const list = fs.existsSync(reg) ? JSON.parse(fs.readFileSync(reg)) : [];
  fs.writeFileSync(reg, JSON.stringify([...list.filter(x => x.id !== rec.id), rec], null, 2)); fs.rmSync(tmp);
  console.log(`✓ ${rec.id} (Wellcome, ${LIC[0]}) → ${files.large}`);
}

const cmd = { find, select, wellcome }[args[0]];
if (!cmd) { console.log('commands: find | select'); process.exit(2); }
cmd().catch(e => { console.error('✗', e.message); process.exit(1); });
