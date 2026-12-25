#!/usr/bin/env node
// Jyapu Samaj Museum catalogue → content/collection/objects.json, with the original photographs in
// production/collection-src/ (gitignored, regenerable). Source: https://museum.jyapusamaj.org.np/ (the museum's own
// online catalogue; the kiosk is made for Jyapu Samaj). No text is written by us: every field is the catalogue's own,
// split into the Nepali text and the English gloss the catalogue gives in brackets. Polite: one request at a time.
//   node scripts/media/jyapu-museum.mjs            fetch what is missing (resumable), then write objects.json
//   node scripts/media/jyapu-museum.mjs --parse    only re-parse the cached pages
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const BASE = 'https://museum.jyapusamaj.org.np/';
const UA = 'NewaHeritageKioskBuilder/1.0 (offline museum kiosk; media curation tool)';
const CACHE = path.join(ROOT, 'production/collection-src'); // html/ and photos/: downloaded data, never executed
const OUT = path.join(ROOT, 'content/collection/objects.json');
const parseOnly = process.argv.includes('--parse');
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(CACHE, 'html'), { recursive: true }); fs.mkdirSync(path.join(CACHE, 'photos'), { recursive: true });

async function get(url, file, binary = false) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return binary ? null : fs.readFileSync(file, 'utf8');
  if (parseOnly) return null;
  for (let a = 1; a <= 4; a++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (binary && !/^image\/(jpeg|png|webp)/.test(r.headers.get('content-type') ?? '')) throw new Error(`not an image: ${r.headers.get('content-type')}`);
      fs.writeFileSync(file + '.part', buf); fs.renameSync(file + '.part', file); await sleep(600);
      return binary ? null : buf.toString('utf8');
    } catch (e) { console.warn(`  ${url}: ${e.message} (attempt ${a})`); await sleep(3000 * a); }
  }
  throw new Error(`gave up on ${url}`);
}
// Devanagari typed as separate parts (अ + ा for आ, ा + े for ो) shows a dotted circle; the standard letters are identical in sight and meaning
const letters = s => s.normalize('NFC').replace(/अा/g, 'आ').replace(/अो/g, 'ओ').replace(/अौ/g, 'औ').replace(/ाे/g, 'ो').replace(/ाै/g, 'ौ');
const decode = s => letters(s).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .split('\n').map(l => l.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean).join('\n').trim();
const LATIN = /[A-Za-z]/, DEVA = /[\u0900-\u097f]/;
/** "नेपाली पाठ (English gloss)" → { ne, en }. Only a bracket holding Latin letters or digits and no Devanagari counts as the gloss ("१६/२०७४ (16/2074)"). */
function split(raw) {
  if (!raw) return { raw: null, ne: null, en: null };
  const glosses = []; let rest = raw.replace(/\(([^()]*)\)/g, (m, g) => /[A-Za-z0-9]/.test(g) && !DEVA.test(g) ? (glosses.push(g.trim()), ' ') : m);
  rest = rest.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  const en = glosses.join('; ').trim() || (!DEVA.test(rest) && LATIN.test(rest) ? rest : null);
  const ne = DEVA.test(rest) ? rest : null;
  return { raw, ne, en: en || null };
}

/** Object names: the first bracket that starts with Latin letters is the romanized name, even when the catalogue left
 *  it unclosed or nested ("देवा (Deva (Ghyadeva)"); Devanagari before and after it is the written name. */
function splitName(raw) {
  const i = raw?.search(/\((?=\s*[A-Za-z])/) ?? -1; if (i < 0) return split(raw);
  let d = 0, end = raw.length; for (let j = i; j < raw.length; j++) { if (raw[j] === '(') d++; else if (raw[j] === ')' && --d === 0) { end = j; break; } }
  const latin = raw.slice(i + 1, end).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  const native = `${raw.slice(0, i)} ${raw.slice(end + 1)}`.replace(/\s+/g, ' ').trim();
  return { raw, ne: DEVA.test(native) ? native : null, en: latin || null };
}

// 1. every object id, from the listing pages (ids need not be contiguous)
const ids = []; let pages = 0;
for (let p = 1; p < 60; p++) {
  const html = await get(`${BASE}?s=&p=${p}`, path.join(CACHE, 'html', `list-${p}.html`));
  if (!html) break; pages = p;
  const found = [...html.matchAll(/href="item\.php\?id=(\d+)"/g)].map(m => +m[1]);
  if (!found.length) break; ids.push(...found.filter(i => !ids.includes(i)));
  if (!/>\s*Next\s*</i.test(html)) break;
}
const total = +(fs.readFileSync(path.join(CACHE, 'html', 'list-1.html'), 'utf8').match(/<p>(\d+) objects<\/p>/)?.[1] ?? 0);
console.log(`${ids.length} object ids on ${pages} listing pages (the catalogue says ${total} objects)`);

// 2. each object page and its photographs
const objects = []; const now = new Date().toISOString().slice(0, 10);
for (const id of ids) {
  const src = `${BASE}item.php?id=${id}`;
  const html = await get(src, path.join(CACHE, 'html', `item-${id}.html`));
  if (!html) { console.warn(`  item ${id}: no page`); continue; }
  const title = decode(html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? '');
  const desc = html.match(/<div class="detail">[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1];
  const fields = {}; for (const m of html.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) fields[decode(m[1]).toLowerCase()] = decode(m[2]);
  const thumbs = [...html.matchAll(/<button[^>]*><img src="(uploads\/[^"]+)"/g)].map(m => m[1]);
  const big = html.match(/<img class="big"[^>]*src="(uploads\/[^"]+)"/)?.[1];
  const photos = [];
  for (const u of [...new Set(thumbs.length ? thumbs : big ? [big] : [])]) {
    const file = path.basename(u).replace(/[^\w.-]/g, '_'); const dest = path.join(CACHE, 'photos', file);
    try { await get(BASE + u.split('/').map(encodeURIComponent).join('/'), dest, true); } catch (e) { console.warn(`  item ${id}: ${e.message}`); continue; }
    if (!fs.existsSync(dest)) continue;
    photos.push({ file, url: BASE + u, sha1: createHash('sha1').update(fs.readFileSync(dest)).digest('hex') });
  }
  const t = splitName(title);
  objects.push({
    id: `jsm-${id}`, catalogueId: id, sourceUrl: src, accessed: now,
    // the object's name as the catalogue writes it: mostly Nepal Bhasa object names, some Nepali; not classified by us
    name: { raw: t.raw, native: t.ne, latin: t.en },
    description: split(desc ? decode(desc) : null),
    accession: split(fields['accession no.'] ?? null),
    material: split(fields['material'] ?? null),
    measurement: split(fields['measurement'] ?? null),
    weight: split(fields['weight'] ?? null),
    condition: split(fields['condition'] ?? null),
    otherFields: Object.fromEntries(Object.entries(fields).filter(([k]) => !['accession no.', 'material', 'measurement', 'weight', 'condition'].includes(k))),
    photos,
  });
  if (objects.length % 50 === 0) console.log(`  ${objects.length}/${ids.length}`);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({
  source: { title: 'Jyapu Samaj Museum: The collection', publisher: 'Jyapu Samaj Museum, Lalitpur', url: BASE, accessed: now, objectsStated: total },
  language: 'Descriptions, materials and conditions are Nepali with an English gloss in brackets; object names are mostly Nepal Bhasa names, some Nepali. Split mechanically; Devanagari typed in parts (अ + ा) is joined into the standard letter (आ); nothing translated or written by the kiosk project.',
  rights: { holder: 'Jyapu Samaj Museum', basis: 'The kiosk is made for Jyapu Samaj; the project owner asked on 2026-12-25 for the museum catalogue to be shown in the kiosk. No licence is stated on the website, and written permission from Jyapu Samaj has not yet been filed.', status: 'permission-pending' },
  objects,
}, null, 1) + '\n');
const np = objects.reduce((n, o) => n + o.photos.length, 0);
console.log(`${objects.length} objects, ${np} photographs, ${objects.filter(o => !o.photos.length).length} without a photograph → ${path.relative(ROOT, OUT)}`);
