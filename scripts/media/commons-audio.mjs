#!/usr/bin/env node
// Licensed music / soundscape curation from Wikimedia Commons (W8).
//   node scripts/media/commons-audio.mjs find "<terms>" [--cat "Category:X"]
//   node scripts/media/commons-audio.mjs select <n> --use <entityId> --role music|ambience --context "why this is appropriate here" [--start 0 --dur 90]
// Only CC0 / PD / CC BY / CC BY-SA. Recordings are attached to the entity they document and used only in that context;
// sacred or ceremonial music is never used as generic background.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'NewaHeritageKioskBuilder/1.0 (offline museum kiosk; media curation tool)';
const args = process.argv.slice(2); const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const strip = h => String(h ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// same licence rule as scripts/media/commons.mjs (not imported: that module runs its CLI on import)
function licenceOk(short = '', usage = '') {
  const s = `${short} ${usage}`.toLowerCase();
  if (/\bnc\b|non-?commercial|\bnd\b|no ?deriv|fair use|copyrighted|all rights/.test(s)) return { ok: false, kind: 'restricted' };
  if (/cc0|public domain|\bpd\b|pd-/.test(s)) return { ok: true, kind: 'public-domain/CC0' };
  if (/cc[- ]by[- ]sa/.test(s)) return { ok: true, kind: 'CC BY-SA' };
  if (/cc[- ]by/.test(s)) return { ok: true, kind: 'CC BY' };
  return { ok: false, kind: 'unknown/unsupported' };
}
const DIR = path.join(ROOT, 'build/commons-audio'); fs.mkdirSync(DIR, { recursive: true });

async function api(params) {
  const u = new URL(API); Object.entries({ format: 'json', formatversion: 2, ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  for (let a = 0; a < 5; a++) {
    const r = await fetch(u, { headers: { 'user-agent': UA } });
    if (r.ok) {
      const j = await r.json().catch(() => null);
      if (j && !j.error) return j;
      if (j?.error && !/maxlag|ratelimited|busy|timeout|internal/i.test(`${j.error.code} ${j.error.info}`)) throw new Error(`Commons API error ${j.error.code}: ${j.error.info}`);
    }
    const wait = Math.min(900, +(r.headers.get('retry-after') ?? 20 * (a + 1)));
    console.log(`  API ${r.status}; waiting ${wait}s`); await new Promise(z => setTimeout(z, wait * 1000));
  }
  throw new Error('Commons API unavailable (rate-limited); result NOT empty, retry later');
}
const IIPROP = { prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata|mediatype' };
const info = p => { const ii = p.imageinfo?.[0]; if (!ii) return null; const m = ii.extmetadata ?? {};
  return { title: p.title, pageUrl: ii.descriptionurl, url: ii.url, mime: ii.mime, duration: ii.duration ?? null, size: ii.size,
    licence: strip(m.LicenseShortName?.value), licenceUrl: m.LicenseUrl?.value ?? null, artist: strip(m.Artist?.value) || null,
    description: strip(m.ImageDescription?.value).slice(0, 400), date: strip(m.DateTimeOriginal?.value) || null,
    categories: strip(m.Categories?.value).split('|').filter(Boolean).slice(0, 10), licenceCheck: licenceOk(m.LicenseShortName?.value, m.UsageTerms?.value) }; };

async function find() {
  const q = args[1]; const cat = flag('--cat'); const pages = [];
  if (cat) pages.push(...((await api({ action: 'query', generator: 'categorymembers', gcmtitle: cat, gcmtype: 'file', gcmlimit: 50, ...IIPROP })).query?.pages ?? []));
  if (q && !q.startsWith('--')) pages.push(...((await api({ action: 'query', generator: 'search', gsrnamespace: 6, gsrsearch: `${q} filetype:audio`, gsrlimit: 40, ...IIPROP })).query?.pages ?? []));
  const seen = new Set(); const all = pages.map(info).filter(c => c && !seen.has(c.title) && seen.add(c.title) && /audio|ogg|video\/webm/.test(c.mime));
  const ok = all.filter(c => c.licenceCheck.ok).map((c, i) => ({ n: i + 1, ...c }));
  fs.writeFileSync(path.join(DIR, 'candidates.json'), JSON.stringify({ query: q, cat, candidates: ok }, null, 2));
  console.log(`${ok.length} licence-OK of ${all.length}`);
  for (const c of ok) console.log(`[${c.n}] ${c.title} | ${c.duration ? Math.round(c.duration) + 's' : '?'} | ${c.licence} | ${c.artist ?? '?'}\n     ${c.description.slice(0, 200)}\n     cats: ${c.categories.join('; ').slice(0, 200)}`);
}

async function select() {
  const n = +args[1]; const use = flag('--use'), role = flag('--role', 'music'), context = flag('--context');
  if (!use || !context) throw new Error('--use <entityId> and --context "<why appropriate>" are required');
  const c = JSON.parse(fs.readFileSync(path.join(DIR, 'candidates.json'))).candidates.find(x => x.n === n);
  if (!c || !c.licenceCheck.ok) throw new Error('candidate missing or licence not OK');
  const tmp = path.join(DIR, 'orig' + path.extname(c.url.split('?')[0]));
  const r = await fetch(c.url, { headers: { 'user-agent': UA } }); if (!r.ok) throw new Error(`download ${r.status} (retry later; Retry-After ${r.headers.get('retry-after')})`);
  fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
  const slug = c.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50);
  const out = path.join(ROOT, 'public/media/sound', `${use}--${slug}.ogg`); fs.mkdirSync(path.dirname(out), { recursive: true });
  const start = flag('--start', '0'), dur = flag('--dur', '120');
  // −24 LUFS: sits under narration; afade in/out; no other alteration of the recording
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', start, '-t', dur, '-i', tmp, '-af', `loudnorm=I=-24:TP=-2,afade=t=in:d=1.5,afade=t=out:st=${Math.max(0, +dur - 3)}:d=3`, '-ac', '2', '-ar', '48000', '-c:a', 'libopus', '-b:a', '96k', out]);
  fs.rmSync(tmp);
  const rec = { id: `sound-${use}-${slug}`, entityId: use, role, context, file: path.relative(path.join(ROOT, 'public'), out), sourceTitle: c.title, sourceUrl: c.pageUrl,
    creator: c.artist, licence: c.licence, licenceUrl: c.licenceUrl, licenceKind: c.licenceCheck.kind, description: c.description, excerpt: { start: +start, seconds: +dur },
    modifications: ['excerpted', 'loudness-normalised to −24 LUFS', 'fades added', 'Opus re-encode'], authenticity: 'authentic-recording', downloaded: new Date().toISOString().slice(0, 10) };
  const reg = path.join(ROOT, 'research/staging/audio-commons.json');
  const list = fs.existsSync(reg) ? JSON.parse(fs.readFileSync(reg)) : [];
  fs.writeFileSync(reg, JSON.stringify([...list.filter(x => x.id !== rec.id), rec], null, 2));
  console.log(`✓ ${rec.id} (${c.licence}) → ${rec.file}`);
}
const cmd = { find, select }[args[0]]; if (!cmd) { console.log('find | select'); process.exit(2); }
cmd().catch(e => { console.error('✗', e.message); process.exit(1); });
