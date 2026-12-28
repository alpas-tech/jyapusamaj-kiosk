// collection:build — the Jyapu Samaj Museum catalogue (content/collection/objects.json, from
// scripts/media/jyapu-museum.mjs) → public/data/collection.json and WebP photographs in public/media/collection/.
// Text is the catalogue's own, never rewritten. Material groups are the kiosk's navigation only, matched on the
// catalogue's own material words. Links to kiosk topics are made only on an exact name match and listed for review.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { P, ROOT, readJSON, writeJSON, writeText, stage } from '../lib/common.mjs';
import { qrFile } from './qr.mjs';

const SRC = path.join(ROOT, 'production/collection-src/photos');
const OUT = path.join(P.media, 'collection');
/** Navigation groups, matched on the catalogue's Nepali or English material words. An object may be in several. */
export const GROUPS = [
  ['clay', /मृण्मय|माटो|clay|terracotta/i],
  ['metal', /पी?ित्तल|पीत्तल|चरेस|ढलौट|तामा|फलाम|सिलावर|काँस|brass|bronze|copper|iron|metal/i],
  ['wood', /काठ|wood|coconut/i],
  ['bamboo', /बाँस|चोया|निगालो|डोरी|जुट|बाब्यो|वेद|bamboo|cane|jute/i],
  ['textile', /उन|कपडा|धागो|cloth|wool|thread/i],
  ['stone', /ढुंगा|प्रस्तर|stone/i],
  ['leather', /छाला|leather/i],
];
const fold = s => (s ?? '').toLowerCase().normalize('NFC').replace(/[\s\-–'’.()]/g, '');

function webp(src, dest, size, q) {
  if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) return;
  // -auto-orient: phone photographs carry EXIF rotation; `>` only ever shrinks, and the aspect ratio is kept
  execFileSync('magick', [src, '-auto-orient', '-resize', `${size}x${size}>`, '-strip', '-quality', String(q), dest + '.part.webp']);
  fs.renameSync(dest + '.part.webp', dest);
}
const dims = f => execFileSync('magick', ['identify', '-format', '%w %h', f + '[0]']).toString().trim().split(' ').map(Number);

export function build() {
  return stage('collection:build', () => {
    const cat = readJSON(path.join(P.content, 'collection/objects.json'), null);
    if (!cat) { console.log('  no catalogue yet: run node scripts/media/jyapu-museum.mjs'); return; }
    const k = readJSON(path.join(P.data, 'knowledge.json'));
    // exact names only: a topic's Nepal Bhasa terms, its romanized terms, titles and other names
    const names = new Map();
    for (const e of k.entities) for (const n of [e.title.en, e.title.new, e.title.ne, ...e.altNames, ...e.nepalBhasa.flatMap(w => [w.term, w.romanized])]) {
      const f = fold(n); if (f.length >= 3) { if (!names.has(f)) names.set(f, new Set()); names.get(f).add(e.id); }
    }
    const terms = new Map(); // Devanagari Nepal Bhasa terms of topics, for single-word matches
    for (const e of k.entities) for (const w of e.nepalBhasa) { const f = fold(w.term); if (f && /[\u0900-\u097f]/.test(f) && [...f].length >= 3) { if (!terms.has(f)) terms.set(f, new Set()); terms.get(f).add(e.id); } }
    const block = readJSON(path.join(P.content, 'collection/link-overrides.json'), { block: {} }).block;
    fs.mkdirSync(OUT, { recursive: true }); const keep = new Set(); const links = [];
    const objects = cat.objects.map(o => {
      const photos = o.photos.map((p, i) => {
        const src = path.join(SRC, p.file); if (!fs.existsSync(src)) return null;
        const base = `${o.catalogueId}-${i + 1}`; const small = `${base}-s.webp`, large = `${base}-l.webp`;
        webp(src, path.join(OUT, small), 520, 72); webp(src, path.join(OUT, large), 1600, 80); keep.add(small); keep.add(large);
        const [w, h] = dims(path.join(OUT, large));
        return { small: `media/collection/${small}`, large: `media/collection/${large}`, w, h };
      }).filter(Boolean);
      const matWords = [o.material.raw, o.material.en].filter(Boolean).join(" ");
      const groups = GROUPS.filter(([, re]) => re.test(matWords)).map(([g]) => g);
      const cand = [o.name.native, o.name.latin, o.name.native?.replace(/\s*[/,].*$/, ''), o.name.latin?.split(/[;/]/)[0]].map(fold).filter(f => f.length >= 3);
      // also single words of the written name that equal a topic's Nepal Bhasa term exactly (धिमे in "यलय् पाै धिमे")
      const words = (o.name.native ?? '').split(/[\s/,:;()]+/).map(fold).filter(w => [...w].length >= 3 && terms.has(w));
      const related = [...new Set([...cand.flatMap(f => [...(names.get(f) ?? [])]), ...words.flatMap(w => [...terms.get(w)])])].filter(id => !(block[o.catalogueId] ?? []).includes(id));
      if (related.length) links.push(`| ${o.catalogueId} | ${o.name.raw} | ${related.join(', ')} |`);
      const two = x => x.ne || x.en ? { ne: x.ne, en: x.en } : null;
      return { id: o.id, n: o.catalogueId, name: o.name, description: two(o.description), accession: two(o.accession), material: two(o.material), measurement: two(o.measurement),
        weight: two(o.weight), condition: two(o.condition), groups, photos, related, sourceUrl: o.sourceUrl, qr: qrFile(o.sourceUrl) };
    });
    for (const f of fs.readdirSync(OUT)) if (!keep.has(f) && f !== 'audio') fs.rmSync(path.join(OUT, f));
    // narration: a synthetic voice reads the catalogue's own name and description, in Nepali and in English
    // (tools/narrate.py <lang> --jobs=build/narration-jobs-collection-<lang>.json --out=production/audio-src/collection-<lang>)
    for (const l of ['ne', 'en']) {
      const voice = readJSON(path.join(P.build, `narration-jobs-${l}.json`), [])[0]?.voice; if (!voice) continue;
      // a slash between two names is read as a pause, not as the word "slash"
      const say = x => x.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
      const jobs = cat.objects.filter(o => o.description[l]).map(o => ({ id: `col-${o.catalogueId}`, kind: 'collection', text: say(l === 'ne' ? `${o.name.native ?? o.name.raw}। ${o.description.ne}` : `${o.name.latin ? o.name.latin + '. ' : ''}${o.description.en}`), voice }));
      writeJSON(path.join(P.build, `narration-jobs-collection-${l}.json`), jobs);
      const src = path.join(ROOT, `production/audio-src/collection-${l}`), dst = path.join(OUT, 'audio', l); fs.mkdirSync(dst, { recursive: true });
      // encoded from which source: content hash, not file dates (a restored synthetic clip is older than the recording it replaces)
      const madeF = path.join(P.build, `collection-audio-${l}.json`), made = readJSON(madeF, {});
      for (const j of jobs) {
        const wav = path.join(src, `${j.id}.wav`), meta = readJSON(path.join(src, `${j.id}.json`), null), out = path.join(dst, `${j.id}.m4a`);
        if (!fs.existsSync(wav) || meta?.text !== j.text) continue;
        const h = crypto.createHash('sha1').update(fs.readFileSync(wav)).digest('hex');
        if (!fs.existsSync(out) || made[j.id] !== h) made[j.id] = h, execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out]);
        const o = objects.find(x => x.id === `jsm-${j.id.slice(4)}`);
        const human = meta.engine === 'human-recording'; // placed by recordings:intake
        (o.voice ??= {})[l] = { audio: `media/collection/audio/${l}/${j.id}.m4a`, subtitles: null, timing: null, duration: meta.seconds, label: human ? 'recorded-voice' : 'synthetic-voice',
          voice: human ? null : voice.character ?? null, ...(human ? { speaker: meta.speaker ?? null } : {}), engine: meta.engine, rateCheck: meta.rateCheck };
      }
      writeJSON(madeF, made);
    }
    const counts = Object.fromEntries(GROUPS.map(([g]) => [g, objects.filter(o => o.groups.includes(g)).length]));
    writeJSON(path.join(P.data, 'collection.json'), { source: { ...cat.source, qr: qrFile(cat.source.url) }, language: cat.language, rights: cat.rights, groups: counts, objects });
    writeText(path.join(ROOT, 'production/COLLECTION_TOPIC_LINKS.md'), `# Collection objects linked to kiosk topics\n\nMade by \`node scripts/run.mjs collection:build\` on an exact match of the object's catalogue name with a topic's title, other name or Nepal Bhasa term, or of one word of the written name with a topic's Nepal Bhasa term. A reviewer should confirm each link; wrong ones are blocked in content/collection/link-overrides.json as \`{ "block": { "<catalogue id>": ["<topic id>"] } }\`.\n\n| Catalogue id | Name in the catalogue | Kiosk topics |\n|---|---|---|\n${links.join('\n')}\n`);
    const bytes = [...keep].reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0);
    const voiced = l => objects.filter(o => o.voice?.[l]).length;
    console.log(`  narration: ne ${voiced('ne')}, en ${voiced('en')} objects`);
    console.log(`  ${objects.length} objects, ${keep.size / 2} photographs (${(bytes / 1e6).toFixed(0)} MB WebP), ${links.length} linked to topics; groups ${JSON.stringify(counts)}`);
  });
}
