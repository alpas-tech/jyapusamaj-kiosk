// photos:register | audio:master | subtitles:align
// Cinematic-production stages (directive 2). Idempotent; every output records where it came from.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { P, ROOT, readJSON, writeJSON, writeText, stage } from '../lib/common.mjs';

const run = promisify(execFile);
const SRC = path.join(ROOT, 'production/audio-src');
const NAR = path.join(P.media, 'narration');
export const LANGS = ['new', 'ne', 'en'];
/** Spoken languages of the language packs (content/i18n/voices.json); Mandarin is spoken once for both Chinese scripts. */
export const PACKS = Object.keys(readJSON(path.join(P.content, 'i18n/voices.json'), { languages: {} }).languages);
const SPOKEN = [...LANGS, ...PACKS];
// plausible speaking rate, chars/s incl. spaces (must match tools/narrate.py RATE). ne above ~15.5 = dropped words
export const RATE = { en: [8, 22], ne: [7, 15.5], new: [4, 22], zh: [2.5, 7.5], ja: [3.5, 10], ko: [3, 10], th: [6, 20] };
export const rateOk = c => c.label === 'recorded-voice' || (c.chars ?? 99) < 10 || (c.charsPerSec >= (RATE[c.lang] ?? [7, 22])[0] && c.charsPerSec <= (RATE[c.lang] ?? [7, 22])[1]); // display priority: Nepal Bhasa → Nepali → English
const pubUrl = f => path.relative(P.public, f).split(path.sep).join('/');

async function pool(items, n, fn) {
  const q = [...items]; let done = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) { await fn(q.shift()); if (++done % 100 === 0) console.log(`    … ${done}/${items.length}`); } }));
}

// ---------------------------------------------------------------- photos
// Commons "Artist" fields are free text; some hold whole licence notes. Show a short name: the credit line the author
// asks for (© Name /), else the user name, else the first 60 characters. The raw text is kept as creatorRaw.
function cleanCreator(c) {
  if (!c || c.length <= 60) return c ?? null;
  const asked = /©\s*([^/©]{3,50}?)\s*\//.exec(c); const user = /User:([^)\s,]+)/.exec(c);
  if (asked) return asked[1].trim() + (user ? ` (${user[1]})` : '');
  if (user) return user[1];
  return c.slice(0, 57).replace(/\s+\S*$/, '') + '…';
}
export function photos() {
  return stage('photos:register', () => {
    const review = readJSON(path.join(P.staging, 'photo-review.json'), { overrides: {} }).overrides;
    const recs0 = fs.readdirSync(P.staging).filter(f => /^photos-.*\.json$/.test(f)).flatMap(f => readJSON(path.join(P.staging, f)));
    const recs = recs0.filter(r => !review[r.id]?.withdraw).map(r => {
      const o = review[r.id] ?? {}; const kind = o.kind ?? r.kind ?? 'photograph';
      const creator = cleanCreator(r.creator);
      return { ...r, creator, creatorRaw: creator !== r.creator ? r.creator : undefined, ...(o.caption ? { caption: o.caption, captionNe: o.captionNe } : {}), kind,
        authenticity: kind === 'artwork' ? 'reproduction-of-artwork' : kind === 'object' ? 'museum-object-photograph' : r.authenticity, reviewNote: o.note ?? null };
    });
    const gaps = fs.readdirSync(P.staging).filter(f => /^photo-gaps-.*\.json$/.test(f)).flatMap(f => readJSON(path.join(P.staging, f)));
    const ok = [], problems = [];
    for (const r of recs) {
      const missing = Object.values(r.files).filter(f => !fs.existsSync(path.join(P.public, f)));
      if (missing.length) { problems.push({ id: r.id, problem: 'missing files', missing }); continue; }
      if (!r.licence || !r.sourceUrl) { problems.push({ id: r.id, problem: 'incomplete provenance' }); continue; }
      const depth = r.files.large.replace(/-large\.jpg$/, '-depth.png');
      // artworks and museum objects are never depth-animated: parallax would misrepresent a painting or a studio object photograph
      // depth parallax is retired (it warped faces); photos move only as one rigid picture, so no depth map is published
      void depth;
      ok.push({ ...r, depth: null });
    }
    const byEntity = {};
    for (const r of ok) {
      const e = byEntity[r.entityId] ??= { hero: null, gallery: [], scenes: {} };
      if (r.role === 'hero' && !e.hero) e.hero = r.id; else if (r.role === 'story' && r.scene) e.scenes[r.scene] = r.id; else e.gallery.push(r.id);
    }
    for (const e of Object.values(byEntity)) if (!e.hero && e.gallery.length) e.hero = e.gallery.shift();
    // an entity-level gap closed later (e.g. by review) no longer counts as a gap
    const openGaps = gaps.filter(g => g.scene || !byEntity[g.entityId]?.hero);
    writeJSON(path.join(P.build, 'photos.json'), { photos: Object.fromEntries(ok.map(r => [r.id, r])), byEntity });
    writeJSON(path.join(P.manifests, 'MEDIA_PROVENANCE.json'), {
      _note: 'Every photograph shipped in the kiosk: source, creator, licence, modifications. Generated reconstructions are listed in ASSET_MANIFEST.json and labelled in the UI.',
      count: ok.length, artworks: ok.filter(r => r.kind === 'artwork').length, objects: ok.filter(r => r.kind === 'object').length, entitiesWithPhotos: Object.keys(byEntity).length, licences: ok.reduce((m, r) => (m[r.licence] = (m[r.licence] ?? 0) + 1, m), {}),
      problems, gaps: openGaps, photos: ok,
    });
    console.log(`  ${ok.length} photos for ${Object.keys(byEntity).length} entities; ${openGaps.length} documented gaps; ${problems.length} problems`);
  });
}

// ---------------------------------------------------------------- audio mastering
// Speech chain: 70 Hz high-pass → gentle 2.5:1 compression → (look-ahead limiter when needed) → two-pass EBU R128\n// loudness to −16 LUFS; delivered AAC verified at ≤ −1.0 dBTP (target −1.5).
// Output AAC-LC mono 48 kHz 96 kb/s (hardware-decodable on Rockchip/Chromium).
const CHAIN = 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=90:makeup=1';
const TARGET = { I: -16, TP: -1.5, LRA: 9 };
const measure = async (src, af, tp = TARGET.TP) => {
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', src, '-af', `${af ? af + ',' : ''}loudnorm=I=${TARGET.I}:TP=${tp}:LRA=${TARGET.LRA}:print_format=json`, '-f', 'null', '-'], { maxBuffer: 1 << 24 });
  return JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1));
};
// AAC encoding adds inter-sample overshoot, so the PCM is mastered to a lower internal peak ceiling and the
// DELIVERED file is measured. When the crest factor exceeds the available headroom, linear gain cannot reach
// −16 LUFS, so a look-ahead limiter set from the measured loudness first trims transient peaks. If the encoded
// file still exceeds −1.0 dBTP, the ceiling is lowered by the overshoot and the clip is re-mastered (max 4 tries).
async function master(src, out, seconds = 99) {
  let tp = TARGET.TP - 1.5, last, best = null;
  const miss = l => Math.max(0, Math.abs(l.outputLUFS - TARGET.I) - 1) + Math.max(0, l.outputTP - TARGET.TP - 0.5);
  for (let attempt = 0; attempt < 7; attempt++) {
    let chain = CHAIN, m = await measure(src, chain, tp);
    const headroom = tp - TARGET.I - 0.5;
    if (+m.input_tp - +m.input_i > headroom) {
      // ffmpeg's limiter ceiling cannot go below 0.0625 (−24 dBFS): a very quiet take is raised first, then limited at the same relative point.
      const lim = Math.pow(10, (+m.input_i + headroom) / 20), pre = lim < 0.07 ? 20 * Math.log10(0.07 / lim) : 0;
      chain = `${CHAIN},${pre ? `volume=${pre.toFixed(2)}dB,` : ''}alimiter=limit=${(lim * Math.pow(10, pre / 20)).toFixed(5)}:attack=2:release=40:level=0`;
      m = await measure(src, chain, tp);
    }
    // loudnorm always runs dynamic on inputs < 3 s, so short clips get a static measured gain into the limiter.
    const ln = seconds < 3
      ? `volume=${(TARGET.I - +m.input_i).toFixed(2)}dB,alimiter=limit=${Math.pow(10, tp / 20).toFixed(5)}:attack=1:release=30:level=0`
      : `loudnorm=I=${TARGET.I}:TP=${tp}:LRA=${TARGET.LRA}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
    await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-af', `${chain},${ln}`, '-ar', '48000', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', `${out}.try${attempt}.m4a`]);
    const o = await measure(`${out}.try${attempt}.m4a`);
    last = { inputLUFS: +m.input_i, outputLUFS: +o.input_i, outputTP: +o.input_tp, limited: chain !== CHAIN, masterCeiling: tp, measured: 'delivered-file' };
    last.file = `${out}.try${attempt}.m4a`;
    if (!best || miss(last) < miss(best)) best = last;
    if (miss(last) === 0) break;
    tp -= Math.max(0.15, Math.min(1.5, (last.outputTP - TARGET.TP - 0.5) + 0.15)); // small steps: overshooting the ceiling costs loudness
  }
  fs.renameSync(best.file, out);
  for (let i = 0; i < 7; i++) fs.rmSync(`${out}.try${i}.m4a`, { force: true });
  const { file, ...res } = best;
  return res;
}

export function audioMaster() {
  return stage('audio:master', async () => {
    const manifestF = path.join(P.manifests, 'NARRATION_MANIFEST.json');
    const prev = new Map((readJSON(manifestF, { clips: [] }).clips).map(c => [`${c.lang}/${c.id}`, c]));
    const clips = [];
    for (const lang of SPOKEN) {
      const dir = path.join(SRC, lang); if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && !f.endsWith('.align.json'))) {
        const meta = readJSON(path.join(dir, f)); if (!fs.existsSync(path.join(dir, `${meta.id}.wav`))) continue;
        clips.push({ lang, meta });
      }
    }
    const out = []; let made = 0;
    await pool(clips, Math.max(2, os.cpus().length - 4), async ({ lang, meta }) => {
      const file = path.join(NAR, lang, `${meta.id}.m4a`); fs.mkdirSync(path.dirname(file), { recursive: true });
      const p = prev.get(`${lang}/${meta.id}`);
      let loud = p?.hash === meta.hash && p?.takeSha256 === meta.takeSha256 && p.duration === meta.seconds && fs.existsSync(file) && p.loudness?.measured === 'delivered-file' && p.loudness.outputTP <= TARGET.TP + 0.5 && Math.abs(p.loudness.outputLUFS - TARGET.I) <= 1 ? p.loudness : null;
      if (!loud) { loud = await master(path.join(SRC, lang, `${meta.id}.wav`), file, meta.seconds); made++; }
      out.push({
        id: meta.id, lang, hash: meta.hash, file: pubUrl(file), duration: meta.seconds, engine: meta.engine, voice: meta.voice,
        rateCheck: meta.rateCheck, charsPerSec: meta.charsPerSec, chars: meta.text?.length ?? null, loudness: loud,
        ...(meta.engine === 'human-recording'
          ? { label: 'recorded-voice', speaker: meta.speaker ?? null, recorded: meta.recorded ?? null, takeSha256: meta.takeSha256 } // a consenting person (recordings:intake)
          : { label: { en: 'synthetic-voice', ne: 'synthetic-voice-draft-translation', new: 'synthetic-voice-unverified-nepal-bhasa' }[lang] ?? 'synthetic-voice-draft-translation',
              modelLicence: { 'kokoro-82m': 'Apache-2.0', 'ngo-nepali-tts-v1': 'Apache-2.0', 'mms-tts-new': 'CC-BY-NC-4.0' }[meta.engine.split('+')[0]] }),
      });
    });
    out.sort((a, b) => (a.lang + a.id).localeCompare(b.lang + b.id));
    const by = l => out.filter(c => c.lang === l);
    writeJSON(manifestF, {
      target: TARGET, chain: CHAIN, codec: 'AAC-LC mono 48 kHz 96 kb/s',
      counts: Object.fromEntries(SPOKEN.map(l => [l, by(l).length])),
      minutes: Object.fromEntries(SPOKEN.map(l => [l, Math.round(by(l).reduce((s, c) => s + c.duration, 0) / 60)])),
      loudnessOutOfSpec: out.filter(c => Math.abs(c.loudness.outputLUFS - TARGET.I) > 1 || c.loudness.outputTP > TARGET.TP + 0.5).map(c => `${c.lang}/${c.id}`),
      clips: out,
    });
    console.log(`  mastered ${made} new, ${out.length} total (${SPOKEN.map(l => `${l} ${by(l).length}`).join(', ')})`);
  });
}

// ---------------------------------------------------------------- aligned subtitles + visemes
const VIS = [[/[mbp]/, 'M'], [/[fv]/, 'F'], [/[ouw]/, 'O'], [/a/, 'A'], [/[eiy]/, 'E'], [/[ltdnr]/, 'L']];
const viseme = c => (VIS.find(([re]) => re.test(c)) ?? [null, 'S'])[1];
const ts = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = (s % 60).toFixed(3).padStart(6, '0'); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${x}`; };

// Chinese, Japanese and Thai are written without spaces between words and get shorter lines.
const TIGHT = /[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff]/; const joined = ws => ws.reduce((s, w) => s + (s && !TIGHT.test(w.w) ? ' ' : '') + w.w, '');
export function cues(words, maxChars = TIGHT.test(words[0]?.w ?? '') ? 24 : 42, maxDur = 6) {
  const out = []; let cur = [];
  const flush = () => { if (cur.length) out.push({ start: cur[0].start, end: cur.at(-1).end, text: joined(cur) }); cur = []; };
  for (const w of words) {
    const len = joined(cur).length + w.w.length + 1;
    if (cur.length && (len > maxChars || w.end - cur[0].start > maxDur)) flush();
    cur.push(w);
    if (/[।॥.?!。？！؟]["”’」』»]?$/.test(w.w)) flush();
  }
  flush();
  for (let i = 0; i < out.length; i++) out[i].end = Math.min(out[i].end + 0.25, out[i + 1]?.start ?? out[i].end + 0.25);
  return out;
}

export function subtitles() {
  return stage('subtitles:align', () => {
    const stats = {}; const lowConfidence = [];
    for (const lang of SPOKEN) {
      const dir = path.join(SRC, lang); if (!fs.existsSync(dir)) continue;
      let n = 0, missing = 0;
      for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && !f.endsWith('.align.json'))) {
        const meta = readJSON(path.join(dir, f)); const af = path.join(dir, `${meta.id}.align.json`);
        if (!fs.existsSync(af)) { missing++; continue; }
        const al = readJSON(af); if (al.hash !== meta.hash) { missing++; continue; }
        const vtt = 'WEBVTT\n\n' + cues(al.words).map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n');
        const base = path.join(NAR, lang, meta.id); fs.mkdirSync(path.dirname(base), { recursive: true });
        writeText(`${base}.vtt`, vtt);
        // compact timing data: words [w,start,end] and viseme keyframes [t,v]
        const vis = []; let last = null;
        for (const c of al.chars) { const v = viseme(c.c); if (v !== last) { vis.push([c.start, v]); last = v; } }
        for (let i = 0; i < al.words.length; i++) { const g = (al.words[i + 1]?.start ?? al.duration) - al.words[i].end; if (g > 0.12) vis.push([al.words[i].end, 'X']); }
        vis.sort((a, b) => a[0] - b[0]);
        writeJSON(`${base}.timing.json`, { words: al.words.map(w => [w.w, w.start, w.end]), visemes: vis, duration: al.duration, aligner: al.aligner, meanScore: al.meanScore });
        const weak = al.words.filter(w => w.score < 0.25).length;
        if (al.meanScore < 0.6 || weak > Math.max(2, al.words.length * 0.15)) lowConfidence.push({ lang, id: meta.id, meanScore: al.meanScore, weakWords: weak });
        n++;
      }
      stats[lang] = { aligned: n, notYetAligned: missing };
    }
    writeJSON(path.join(P.manifests, 'SUBTITLE_MANIFEST.json'), {
      method: 'Word timings from forced alignment of the actual narration audio (torchaudio MMS_FA; uroman for Devanagari). No estimated timings.',
      stats, lowConfidence,
    });
    console.log(`  ${Object.entries(stats).map(([l, s]) => `${l}: ${s.aligned} aligned, ${s.notYetAligned} pending`).join('; ')}; ${lowConfidence.length} low-confidence clips flagged`);
  });
}

// ---------------------------------------------------------------- ambient beds + licensed music
// Beds sit 10 LU under narration (−26 LUFS) and are ducked a further ~9 dB in-app while narration plays.
// Ogg Opus, because Web Audio decodes it gaplessly (AAC priming would click at the loop point).
export const BED_BY_CATEGORY = { festivals: 'dawn', dances: 'dawn', music: 'dawn', food: 'warm', clothing: 'warm', 'jyapu-community': 'warm',
  'community-institutions': 'warm', folklore: 'legend', history: 'legend', spirituality: 'legend', rituals: 'legend', 'heritage-sites': 'legend',
  'cultural-preservation': 'legend', craftsmanship: 'workshop', architecture: 'workshop', arts: 'workshop', agriculture: 'workshop', language: 'warm', scripts: 'warm', instruments: 'dawn' };
// Generated sound of the place where the story happens (tools/ambient.py PLACES), chosen per topic. Never music: dances and
// private rites keep the quiet mood beds above rather than a crowd or street that would misplace them.
export const PLACE_BY_TOPIC = {
  crowd: ['bhoto-jatra', 'bisket-jatra', 'rato-machhindranath-jatra', 'seto-machhindranath-jatra', 'yenya-indra-jatra', 'gai-jatra-saparu', 'ghode-jatra',
    'holi-in-newar-tradition', 'krishna-janmashtami-patan', 'sikali-jatra', 'mataya', 'samyak-mahadan', 'pancha-dan', 'buddha-jayanti', 'lakhe-dance', 'pulukisi'],
  night: ['kartik-nach', 'pahan-charhe', 'gathamuga-charhe', 'mha-puja', 'swanti-tihar', 'yomari-punhi', 'sakimila-punhi'],
  water: ['saptapatal-pond', 'pimbahal-pokhari', 'kumbheshwar-janai-purnima-mela', 'kumbheshwar-shiva', 'sithi-nakha', 'nag-panchami'],
  rain: ['ropain-transplanting', 'gunla'],
  fields: ['rice-cultivation'],
  town: ['patan-durbar-square', 'krishna-mandir', 'golden-temple-hiranya-varna-mahavihar', 'mahabouddha-temple', 'kirtipur', 'history-of-lalitpur', 'malla-period',
    'siddhi-narasimha-malla', 'rana-period', 'newar-heritage-preservation', '2015-earthquake-and-recovery', 'guthi-system', 'guthi-bill-2019', 'nepal-sambat-era'],
};
export const bedFor = (entityId, category) => Object.entries(PLACE_BY_TOPIC).find(([, ids]) => ids.includes(entityId))?.[0] ?? BED_BY_CATEGORY[category] ?? 'warm';
// ---------------------------------------------------------------- authentic video (licensed footage)
// Original files stay untouched in production/video-src (re-downloadable: originalUrl + sha256). The kiosk copy is
// H.264 High@4.1 (Rockchip hardware decode), ≤1080p, CRF 23 / ≤4.5 Mb/s, AAC 128k with the soundtrack level-matched
// to −18 LUFS by static gain into a −1.5 dBTP limiter — no edits, no cuts, no added music. Poster frame at 30 %.
export function videos() {
  return stage('video:process', async () => {
    const out = path.join(P.media, 'video'); fs.mkdirSync(out, { recursive: true });
    const list = [];
    for (const r of fs.readdirSync(P.staging).filter(f => /^video-.*\.json$/.test(f)).flatMap(f => readJSON(path.join(P.staging, f)))) {
      const src = path.join(ROOT, r.originalFile); const mp4 = path.join(out, `${r.id}.mp4`); const poster = path.join(out, `${r.id}.jpg`);
      if (!fs.existsSync(src) && !fs.existsSync(mp4)) { console.log(`  ✗ ${r.id}: original missing (download ${r.originalUrl})`); continue; }
      let processing = readJSON(path.join(out, `${r.id}.json`), null);
      if (!fs.existsSync(mp4) || processing?.sha256 !== r.originalSha256) {
        const sha = createHash('sha256').update(fs.readFileSync(src)).digest('hex');
        if (sha !== r.originalSha256) { console.log(`  ✗ ${r.id}: checksum mismatch`); continue; }
        const m0 = await measure(src); const gain = +(-18 - +m0.input_i).toFixed(2);
        await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-map', '0:v:0', '-map', '0:a:0', '-vf', "scale='min(1920,iw)':-2", '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p',
          '-crf', '23', '-maxrate', '4500k', '-bufsize', '9M', '-af', `volume=${gain}dB,alimiter=limit=${(10 ** (-1.5 / 20)).toFixed(4)}:attack=5:release=80:level=false`, '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
          '-movflags', '+faststart', mp4 + '.part.mp4']);
        fs.renameSync(mp4 + '.part.mp4', mp4);
        const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=width,height', '-of', 'json', mp4]);
        const pr = JSON.parse(stdout); const dur = +pr.format.duration; const vs = pr.streams.find(x => x.width);
        await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-ss', String(dur * 0.3), '-i', mp4, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', poster]);
        const m1 = await measure(mp4);
        processing = { sha256: sha, duration: +dur.toFixed(2), width: vs.width, height: vs.height, gainDb: gain, inputLUFS: +m0.input_i, outputLUFS: +m1.input_i, outputTP: +m1.input_tp,
          codec: 'H.264 High@4.1 CRF 23 ≤4.5 Mb/s + AAC-LC 128 kb/s', modifications: ['transcoded to H.264/AAC', `audio static gain ${gain} dB + −1.5 dBTP limiter`, ...(vs.width < 1920 ? [] : [])] };
        writeJSON(path.join(out, `${r.id}.json`), processing);
      }
      list.push({ ...r, file: pubUrl(mp4), poster: pubUrl(poster), bytes: fs.statSync(mp4).size, processing });
    }
    writeJSON(path.join(P.manifests, 'AUTHENTIC_VIDEO.json'), { _note: 'Licensed third-party footage, unedited apart from transcoding and audio level-matching. Story films are listed separately in VIDEO_MANIFEST.', videos: list });
    console.log(`  ${list.length} authentic video clip(s)`);
  });
}

export function beds() {
  return stage('audio:beds', async () => {
    const src = path.join(SRC, 'beds'); const out = path.join(P.media, 'beds'); fs.mkdirSync(out, { recursive: true });
    const meta = readJSON(path.join(src, 'beds.json'));
    const list = [];
    for (const [mood, m] of Object.entries(meta)) {
      const f = path.join(out, `${mood}.ogg`);
      // fixed gain (not dynamic loudnorm) so the loop seam stays sample-continuous
      const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', path.join(src, `${mood}.wav`), '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { maxBuffer: 1 << 24 });
      const I = +JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1)).input_i;
      await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', path.join(src, `${mood}.wav`), '-af', `volume=${(-26 - I).toFixed(2)}dB`, '-ar', '48000', '-c:a', 'libopus', '-b:a', '96k', f]);
      list.push({ id: `bed-${mood}`, mood, file: pubUrl(f), ...m, loudnessTarget: -26, label: 'original synthetic ambient bed (not traditional music)' });
    }
    // Licensed field recordings: the original is kept untouched in production/audio-src/recordings; the kiosk copy gets a
    // static gain toward −28 LUFS with a true-peak limiter at −1.5 dBTP (no EQ, no denoise, no edits), encoded AAC 160k.
    // The applied gain and the delivered-file loudness are recorded, so the processing is documented, not hidden.
    const staged = [];
    const recOut = path.join(P.media, 'recordings'); fs.mkdirSync(recOut, { recursive: true });
    for (const r of fs.readdirSync(P.staging).filter(f => /^audio-.*\.json$/.test(f)).flatMap(f => readJSON(path.join(P.staging, f)))) {
      const srcF = path.join(ROOT, r.originalFile); if (!fs.existsSync(srcF)) { console.log(`  ✗ ${r.id}: original missing`); continue; }
      const sha = createHash('sha256').update(fs.readFileSync(srcF)).digest('hex');
      if (r.originalSha256 && sha !== r.originalSha256) { console.log(`  ✗ ${r.id}: original checksum mismatch`); continue; }
      const out = path.join(recOut, `${r.id}.m4a`);
      const m0 = await measure(srcF);
      const gain = +(-28 - +m0.input_i).toFixed(2);
      await run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', srcF, '-af', `volume=${gain}dB,alimiter=limit=${(10 ** (-1.5 / 20)).toFixed(4)}:attack=5:release=80:level=false`, '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]);
      const m1 = await measure(out);
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]);
      staged.push({ ...r, file: pubUrl(out), duration: +(+stdout).toFixed(2),
        processing: { gainDb: gain, limiterCeilingDbTP: -1.5, inputLUFS: +m0.input_i, inputTP: +m0.input_tp, outputLUFS: +m1.input_i, outputTP: +m1.input_tp, measured: 'delivered-file', codec: 'AAC-LC 160 kb/s 48 kHz' },
        modifications: [`static gain ${gain} dB`, 'true-peak limiter at −1.5 dBTP', 'resampled to 48 kHz', 'AAC re-encode'] });
    }
    writeJSON(path.join(P.manifests, 'AUDIO_LICENSING.json'), {
      _note: 'Every non-speech sound in the kiosk. Synthetic beds are original works. Recorded music/soundscapes are used only with a compatible licence and only in their own cultural context (never sacred/ceremonial music as generic background).',
      beds: list, licensedRecordings: staged, categoryMap: BED_BY_CATEGORY,
    });
    console.log(`  ${list.length} beds, ${staged.length} licensed recordings`);
  });
}
