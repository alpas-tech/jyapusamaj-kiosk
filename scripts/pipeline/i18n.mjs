// i18n:strings  every English string a visitor can meet (tools/i18n.py)
// i18n:packs    content/translations/packs/<lang> + mastered narration → public/data/packs/<lang>.json, fonts, index.json
// i18n:report   measured coverage per language and topic → manifests/LANGUAGE_COVERAGE.json, production/LANGUAGE_COVERAGE.md
// A pack is offered to visitors only when the gate below passes. Nothing here is set by hand.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { P, ROOT, readJSON, writeJSON, writeText, stage } from '../lib/common.mjs';

export const PACK_FORMAT = 1;
const PY = path.join(ROOT, 'tools/.venv/bin/python');
const OUT = path.join(P.data, 'packs');
const registry = () => readJSON(path.join(P.content, 'i18n/languages.json')).languages;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
/** Same function as src/i18n/packs.ts key(). */
export function key(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const strings = () => stage('i18n:strings', () => { execFileSync('python3', [path.join(ROOT, 'tools/i18n.py'), 'strings'], { stdio: 'inherit' }); });
const allStrings = () => readJSON(path.join(P.build, 'i18n/strings.json'));

/** Clip ids a complete language must speak: every published topic introduction and story scene. */
function clipIds(k) {
  const id = v => path.basename(v.en.audio, '.m4a');
  return { topics: k.entities.filter(e => e.voice.en).map(e => [e.id, id(e.voice)]), scenes: k.stories.flatMap(s => s.scenes.filter(c => c.voice.en).map(c => [s.entityId, id(c.voice)])) };
}
function voices(speech, k) {
  const clips = new Map(readJSON(path.join(P.manifests, 'NARRATION_MANIFEST.json'), { clips: [] }).clips.filter(c => c.lang === speech).map(c => [c.id, c])); const out = {};
  const { topics, scenes } = clipIds(k);
  for (const [, id] of [...topics, ...scenes]) {
    const c = clips.get(id); if (!c || !fs.existsSync(path.join(P.public, c.file))) continue; const base = c.file.replace(/\.m4a$/, ''), timed = fs.existsSync(path.join(P.public, `${base}.timing.json`));
    out[id] = { audio: c.file, duration: c.duration, voice: c.voice?.character ?? null, subtitles: timed ? `${base}.vtt` : null, timing: timed ? `${base}.timing.json` : null };
  }
  return out;
}
const translation = l => readJSON(path.join(P.content, 'translations/packs', l.code, 'strings.json'), null);

function write(l, tr, list, k, extra = {}) {
  const ui = {}, t = {}; let done = 0;
  for (const x of list) { const s = tr.strings[x.id]; if (!s) continue; done++; if (x.key) ui[x.key] = s; else t[key(x.en)] = s; }
  const voice = voices(l.speech ?? l.code, k), need = clipIds(k), total = need.topics.length + need.scenes.length, spoken = Object.keys(voice).length, timed = Object.values(voice).filter(v => v.timing).length;
  const find = readJSON(path.join(P.content, 'translations/packs', l.code, 'readings.json'), null);
  const body = { format: PACK_FORMAT, lang: l.code, review: readJSON(path.join(P.content, 'translations/REVIEWS.json'), { languages: {} }).languages?.[l.code]?.reviewer ? 'reviewed' : 'draft', ui, t, voice, ...(find ? { find: Object.fromEntries(Object.entries(find).map(([en, r]) => [key(en), r])) } : {}) };
  const version = sha(JSON.stringify(body)).slice(0, 12); const json = JSON.stringify({ ...body, version });
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `${l.code}.json`), json);
  const font = extra.font === false ? null : fontFor(l, json);
  const coverage = { strings: done / list.length, narration: total ? spoken / total : 0, subtitles: total ? timed / total : 0 };
  // The gate: every sentence translated, every narrated scene and topic spoken in the language, every clip subtitled.
  const offered = !extra.test && coverage.strings === 1 && coverage.narration === 1 && coverage.subtitles === 1;
  return { code: l.code, file: `data/packs/${l.code}.json`, format: PACK_FORMAT, version, bytes: Buffer.byteLength(json), sha256: sha(json), offered, review: body.review, fonts: font ? [font] : [], contentVersion: k.contentVersion, coverage };
}
function fontFor(l, text) {
  if (['latn', 'deva', 'cyrl'].includes(l.script)) return null; // Noto Sans and Noto Sans Devanagari are already in the kiosk
  const r = execFileSync(PY, ['-I', path.join(ROOT, 'tools/packfont.py'), l.script, path.join(P.public, 'fonts/packs', `${l.code}.woff2`)], { input: text, encoding: 'utf8' }).trim();
  if (r) console.log(`  ${l.code}: ${r}`);
  return { family: 'Pack Text', file: `fonts/packs/${l.code}.woff2`, role: 'text' };
}
export const packs = () => stage('i18n:packs', () => {
  const k = readJSON(path.join(P.data, 'knowledge.json')), list = allStrings(), idx = [];
  for (const l of registry()) { if (l.core) continue; const tr = translation(l); if (tr) idx.push(write(l, tr, list, k)); }
  // Test language: English in brackets, 35 % longer. Text on screen without brackets is hard-coded (scripts/qa/i18n.mjs).
  if (process.env.PSEUDO) idx.push(write({ code: 'xx', script: 'latn' }, { strings: Object.fromEntries(list.map(x => [x.id, `⟦${x.en}${'·'.repeat(Math.ceil(x.en.length * .35)).replace(/(.{7})/g, '$1 ')}⟧`])) }, list, k, { test: true }));
  writeJSON(path.join(OUT, 'index.json'), { format: PACK_FORMAT, packs: idx });
  for (const f of fs.readdirSync(OUT)) if (f !== 'index.json' && !idx.some(p => `${p.code}.json` === f)) fs.rmSync(path.join(OUT, f)); // generated files of packs that no longer exist
  for (const p of idx) console.log(`  ${p.code}: ${(p.coverage.strings * 100).toFixed(1)} % text, ${(p.coverage.narration * 100).toFixed(1)} % narration, ${(p.bytes / 1e6).toFixed(1)} MB, ${p.offered ? 'offered' : 'held back'}`);
});

export const report = () => stage('i18n:report', () => {
  const k = readJSON(path.join(P.data, 'knowledge.json')), list = allStrings(), idx = readJSON(path.join(OUT, 'index.json'), { packs: [] }).packs;
  const byEn = new Map(list.filter(x => !x.key).map(x => [x.en, x])); const ids = clipIds(k); const langs = {};
  const strs = e => { const s = k.stories.find(x => x.entityId === e.id); const quiz = k.quiz.filter(q => q.entityId === e.id);
    return { topic: [e.title.en, e.summary, e.description, e.culturalSignificance, e.facts[0], e.audiences.child, ...(e.process ?? []).flatMap(x => [x.step, x.detail]), ...e.hotspots.map(h => h.label)],
      story: s ? [s.title, ...s.scenes.flatMap(c => [c.heading, c.narration])] : [], quiz: quiz.flatMap(q => [q.q, ...q.options, q.explain]), captions: [e.photos.hero, ...e.photos.gallery, ...e.photos.scenes].filter(Boolean).map(p => p.caption) }; };
  const REVIEWS = readJSON(path.join(P.content, 'translations/REVIEWS.json'), { languages: {} }), LOWCONF = readJSON(path.join(P.manifests, 'SUBTITLE_MANIFEST.json'), { lowConfidence: [] }).lowConfidence;
  for (const l of registry()) {
    if (l.core) continue; const tr = translation(l), info = idx.find(p => p.code === l.code); const kinds = {};
    for (const x of list) { const g = x.key ? 'interface' : x.kind; (kinds[g] ??= [0, 0])[1]++; if (tr?.strings[x.id]) kinds[g][0]++; }
    const v = tr ? voices(l.speech ?? l.code, k) : {}; const own = readJSON(path.join(P.content, 'translations/packs', l.code, 'terms.json'), {});
    const topics = tr ? k.entities.map(e => { const s = strs(e), n = a => { const u = a.filter(Boolean).filter(x => byEn.has(x)); return [u.filter(x => tr.strings[byEn.get(x).id]).length, u.length]; }; const need = [...ids.topics, ...ids.scenes].filter(([t]) => t === e.id);
      return { id: e.id, topic: n(s.topic), story: n(s.story), quiz: n(s.quiz), captions: n(s.captions), narration: [need.filter(([, c]) => v[c]).length, need.length] }; }) : [];
    // Three separate review stages: AI translation, technical integration (measured), native-speaker review (named person only).
    const nat = REVIEWS.languages?.[l.code] ?? null; const low = LOWCONF.filter(x => x.lang === (l.speech ?? l.code)).length;
    const stages = { ai: tr ? `${tr.translator ?? 'AI draft'}${tr.derivedFrom ? `; converted from ${tr.derivedFrom} with OpenCC` : ''}` : 'not started',
      technical: !tr ? 'not started' : info?.offered ? `complete: 100 % text, narration and subtitles; ${low} low-confidence subtitle alignments to listen to` : 'incomplete',
      native: nat?.reviewer ? `reviewed by ${nat.reviewer} (${nat.role ?? 'reviewer'}), ${nat.date}: ${nat.scope}` : 'not reviewed' };
    langs[l.code] = { name: l.en, engine: l.voice, status: info?.offered ? 'offered' : tr ? 'in preparation' : 'not started', review: nat?.reviewer ? 'native review recorded' : tr ? 'AI draft, no human review' : null, stages,
      strings: info?.coverage.strings ?? 0, narration: info?.coverage.narration ?? 0, subtitles: info?.coverage.subtitles ?? 0, terms: Object.keys(own).length, packBytes: info?.bytes ?? 0, kinds, topicsComplete: topics.filter(t => ['topic', 'story', 'quiz', 'captions', 'narration'].every(f => t[f][0] === t[f][1])).length, topics };
  }
  const terms = readJSON(path.join(P.content, 'i18n/terminology.json')).terms.length;
  writeJSON(path.join(P.manifests, 'LANGUAGE_COVERAGE.json'), { strings: list.length, terms, topics: k.entities.length, languages: langs });
  const pc = x => `${(x * 100).toFixed(1)} %`;
  writeText(path.join(ROOT, 'production/LANGUAGE_COVERAGE.md'), `# Language coverage\n\nMeasured by \`node scripts/run.mjs i18n:report\` from the files on disk. A language is offered to visitors only at 100 % text, narration and subtitles.\n\n| Language | Status | Text (${list.length} strings) | Narration | Subtitles | Terms (${terms}) | Topics complete (${k.entities.length}) | Voice engine | Review |\n|---|---|---|---|---|---|---|---|---|\n${Object.entries(langs).map(([c, x]) => `| ${x.name} (${c}) | ${x.status} | ${pc(x.strings)} | ${pc(x.narration)} | ${pc(x.subtitles)} | ${x.terms} | ${x.topicsComplete} | ${x.engine ?? 'none verified'} | ${x.review ?? '-'} |`).join('\n')}\n\n## Review stages\n\nThree separate stages. Only the third makes a translation \"reviewed\", and only a named person can complete it (\`content/translations/REVIEWS.json\`).\n\n| Language | 1. AI translation | 2. Technical integration (measured) | 3. Native-speaker review |\n|---|---|---|---|\n${Object.entries(langs).map(([c, x]) => `| ${x.name} (${c}) | ${x.stages.ai} | ${x.stages.technical} | ${x.stages.native} |`).join('\n')}\n\nNepal Bhasa, Nepali and English are core languages; see production/COVERAGE_REPORT.md. Nepal Bhasa text is sourced (not translated) and unverified; Nepali is an AI draft; neither has had native review.\n`);
  console.log(`  ${Object.values(langs).filter(x => x.status === 'offered').length} packs offered, ${Object.values(langs).filter(x => x.status === 'in preparation').length} in preparation`);
});
