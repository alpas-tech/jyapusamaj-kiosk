// recordings:intake — real voices replace synthetic ones.
//
// A person records a script from the recording kit (production/recording-kit/, made by `recordings:kit`). The take goes to
// production/recordings-src/<lang>/<script id>.wav (or .flac) and gets one line in content/recordings/takes.json; the speaker
// is listed once in content/recordings/speakers.json with their signed consent. This stage then puts each valid take where
// the synthetic clip was (production/audio-src/<lang>/ or …/collection-<lang>/), keeps the synthetic clip aside in
// synthetic/, and marks it engine "human-recording". audio:master, subtitles:align and collection:build pick it up from
// there; the app shows "Recorded voice" and the speaker's chosen credit instead of "Synthetic voice".
//
// A take is used only if: the speaker exists, has signed consent covering the kiosk exhibition, has not withdrawn it and
// speaks that language; the file exists; and the script has not changed since it was recorded (scriptHash). When a take
// stops being valid (consent withdrawn, script changed, line removed) the synthetic clip is put back.
// No personal data beyond the credit the speaker chose is stored here; signed forms stay on paper with Jyapu Samaj.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { P, ROOT, readJSON, writeJSON, writeText, stage } from '../lib/common.mjs';

const REC = path.join(ROOT, 'content/recordings');
const TAKES = path.join(ROOT, 'production/recordings-src');
const AUDIO = path.join(ROOT, 'production/audio-src');
const KIT = path.join(ROOT, 'production/recording-kit');
export const LANGS = ['new', 'ne', 'en'];
export const scriptHash = text => crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

/** Every script the kiosk speaks, per language: { id, text, kind, dir } (dir = where its audio lives). */
export function scripts(lang) {
  const out = new Map();
  for (const [file, dir] of [[`narration-jobs-${lang}.json`, lang], [`narration-jobs-collection-${lang}.json`, `collection-${lang}`]])
    for (const j of readJSON(path.join(P.build, file), [])) out.set(j.id, { id: j.id, text: j.text, kind: j.kind ?? 'narration', dir });
  return out;
}

function validTakes(problems) {
  const speakers = new Map((readJSON(path.join(REC, 'speakers.json'), { speakers: [] }).speakers).map(s => [s.id, s]));
  const takes = readJSON(path.join(REC, 'takes.json'), { takes: [] }).takes;
  const byLang = Object.fromEntries(LANGS.map(l => [l, scripts(l)]));
  const ok = [];
  for (const t of takes) {
    const where = `${t.lang}/${t.id}`; const bad = m => problems.push(`| ${where} | ${m} |`);
    const s = speakers.get(t.speaker), job = byLang[t.lang]?.get(t.id);
    if (!job) { bad('no script with this id in this language'); continue; }
    if (!s) { bad(`speaker "${t.speaker}" is not in speakers.json`); continue; }
    if (s.withdrawn) { bad('the speaker withdrew consent: synthetic voice restored'); continue; }
    if (!s.consent?.signed || !(s.consent.scope ?? []).includes('kiosk-exhibition')) { bad('no signed consent covering the kiosk exhibition'); continue; }
    if (!(s.languages ?? []).includes(t.lang)) { bad(`speaker is not listed for language "${t.lang}"`); continue; }
    const file = ['wav', 'flac'].map(x => path.join(TAKES, t.lang, `${t.id}.${x}`)).find(f => fs.existsSync(f));
    if (!file) { bad(`file missing: production/recordings-src/${t.lang}/${t.id}.wav`); continue; }
    if (t.scriptHash !== scriptHash(job.text)) { bad('the script changed after this take was recorded: record it again'); continue; }
    ok.push({ ...t, file, job, credit: s.credit ?? null });
  }
  return ok;
}

const seconds = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

export function recordingsIntake() {
  return stage('recordings:intake', () => {
    const problems = []; const takes = validTakes(problems); const live = new Set(takes.map(t => `${t.job.dir}/${t.id}`));
    let placed = 0, kept = 0, restored = 0;
    for (const t of takes) {
      const dir = path.join(AUDIO, t.job.dir), aside = path.join(dir, 'synthetic'); fs.mkdirSync(aside, { recursive: true });
      const wav = path.join(dir, `${t.id}.wav`), meta = path.join(dir, `${t.id}.json`), hash = sha256(t.file);
      const cur = readJSON(meta, null);
      if (cur?.engine === 'human-recording' && cur.takeSha256 === hash && fs.existsSync(wav)) { kept++; continue; }
      if (cur && cur.engine !== 'human-recording' && fs.existsSync(wav)) { fs.renameSync(wav, path.join(aside, `${t.id}.wav`)); fs.renameSync(meta, path.join(aside, `${t.id}.json`)); }
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', t.file, '-ac', '1', '-c:a', 'pcm_s16le', wav]);
      const syn = readJSON(path.join(aside, `${t.id}.json`), {}); const sec = seconds(wav);
      writeJSON(meta, { id: t.id, hash: syn.hash ?? null, lang: t.lang, engine: 'human-recording', voice: null, text: t.job.text, seconds: +sec.toFixed(3),
        charsPerSec: +(t.job.text.length / sec).toFixed(2), rateCheck: 'not-applicable', speaker: t.credit, speakerId: t.speaker, recorded: t.recorded ?? null,
        checkedBy: t.checkedBy ?? null, takeFile: path.relative(ROOT, t.file), takeSha256: hash });
      fs.rmSync(path.join(dir, `${t.id}.align.json`), { force: true }); placed++;
    }
    // takes that are no longer valid: the synthetic clip comes back
    for (const d of fs.existsSync(AUDIO) ? fs.readdirSync(AUDIO) : []) {
      const dir = path.join(AUDIO, d); if (!fs.statSync(dir).isDirectory()) continue;
      for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && !f.endsWith('.align.json'))) {
        const m = readJSON(path.join(dir, f), null); if (m?.engine !== 'human-recording' || live.has(`${d}/${m.id}`)) continue;
        for (const x of ['wav', 'json', 'align.json']) fs.rmSync(path.join(dir, `${m.id}.${x}`), { force: true });
        for (const x of ['wav', 'json']) { const a = path.join(dir, 'synthetic', `${m.id}.${x}`); if (fs.existsSync(a)) fs.renameSync(a, path.join(dir, `${m.id}.${x}`)); }
        restored++;
      }
    }
    const count = l => takes.filter(t => t.lang === l).length;
    writeText(path.join(ROOT, 'production/RECORDINGS_STATUS.md'), `# Recorded voices\n\nMade by \`node scripts/run.mjs recordings:intake\`. How to record: production/recording-kit/README.md.\n\n` +
      `| Language | Recorded takes in use | Scripts |\n|---|---|---|\n${LANGS.map(l => `| ${l} | ${count(l)} | ${scripts(l).size} |`).join('\n')}\n\n` +
      `## Takes not used\n\n${problems.length ? `| Take | Why |\n|---|---|\n${problems.join('\n')}` : 'None.'}\n`);
    console.log(`  ${takes.length} recorded takes in use (${LANGS.map(l => `${l} ${count(l)}`).join(', ')}): ${placed} placed, ${kept} unchanged, ${restored} reverted to synthetic; ${problems.length} not used`);
  });
}

// ---------------------------------------------------------------- the kit the recording team works from
export function recordingsKit() {
  return stage('recordings:kit', () => {
    fs.mkdirSync(KIT, { recursive: true });
    const csv = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = [];
    for (const l of LANGS) {
      const list = [...scripts(l).values()];
      if (!list.length) continue;
      // a table for the recording session: the file name to save, the exact text to read, the hash to copy into takes.json
      writeText(path.join(KIT, `scripts-${l}.csv`), '\ufeffsave_as,kind,text,scriptHash\n' + list.map(j => [`${j.id}.wav`, j.kind, j.text, scriptHash(j.text)].map(csv).join(',')).join('\n') + '\n');
      rows.push(`| ${l} | ${list.length} | ${list.filter(j => j.kind === 'collection').length} | scripts-${l}.csv |`);
    }
    writeText(path.join(KIT, 'SCRIPT_COUNTS.md'), `# Scripts to record\n\n| Language | Scripts | Of which museum objects | File |\n|---|---|---|---|\n${rows.join('\n')}\n`);
    console.log(`  recording kit: ${rows.length} languages → production/recording-kit/`);
  });
}
