#!/usr/bin/env node
// Automated validation of the whole media library: every narration clip, story film, licensed video, field recording and
// ambience bed is probed with ffprobe; subtitles are parsed and checked against the media they belong to.
//   node scripts/qa/media-validate.mjs [--frames]   → reports/MEDIA_VALIDATION.md, reports/qa/media-validation.json
//   --frames also writes one contact sheet per 12 films (4 frames each) to reports/screens/films/ for a person to look at.
import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const run = promisify(execFile); const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'); const PUB = path.join(ROOT, 'public');
const k = JSON.parse(fs.readFileSync(path.join(PUB, 'data/knowledge.json'))); const issues = []; const stats = {};
const bad = (kind, file, msg) => issues.push({ kind, file, msg });
const probe = async f => { try { const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,sample_rate,channels', '-of', 'json', f]); return JSON.parse(stdout); } catch (e) { return { error: String(e.stderr || e.message).slice(0, 200) }; } };
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { for (let x; (x = q.shift()) !== undefined;) await fn(x); })); }
const vttEnd = f => { const t = fs.readFileSync(f, 'utf8'); if (!t.startsWith('WEBVTT')) return null; const ends = [...t.matchAll(/--> (\d+):(\d+):(\d+)\.(\d+)|--> (\d+):(\d+)\.(\d+)/g)].map(m => m[1] !== undefined ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : +m[5] * 60 + +m[6] + +m[7] / 1000); return { cues: ends.length, end: Math.max(0, ...ends) }; };

// narration: every clip the data refers to
const clips = new Map();
const addVoice = v => { if (v?.audio) clips.set(v.audio, v); };
for (const s of k.stories) for (const sc of s.scenes) for (const v of Object.values(sc.voice ?? {})) addVoice(v);
for (const e of k.entities) for (const v of Object.values(e.voice ?? {})) addVoice(v);
for (const p of fs.readdirSync(path.join(PUB, 'data/packs')).filter(f => f.endsWith('.json') && f !== 'index.json')) {
  const j = JSON.parse(fs.readFileSync(path.join(PUB, 'data/packs', p))); for (const v of Object.values(j.voice ?? {})) addVoice(v);
}
stats.narration = { clips: clips.size, seconds: 0, byLang: {} };
await pool([...clips.values()], 8, async v => {
  const f = path.join(PUB, v.audio); const lang = v.audio.split('/')[2]; const b = (stats.narration.byLang[lang] ??= { clips: 0, seconds: 0 }); b.clips++;
  if (!fs.existsSync(f)) return bad('narration', v.audio, 'missing file');
  const p = await probe(f); if (p.error) return bad('narration', v.audio, `cannot be decoded: ${p.error}`);
  const a = p.streams?.find(s => s.codec_type === 'audio'); const d = +p.format?.duration;
  if (!a) bad('narration', v.audio, 'no audio stream'); else if (a.codec_name !== 'aac' && a.codec_name !== 'opus') bad('narration', v.audio, `codec ${a.codec_name}`);
  if (!(d > 0.3)) bad('narration', v.audio, `duration ${d}s`); if (v.duration && Math.abs(d - v.duration) > 0.6) bad('narration', v.audio, `data says ${v.duration}s, file is ${d.toFixed(2)}s`);
  if (v.timing && !fs.existsSync(path.join(PUB, v.timing))) bad('narration', v.audio, 'timing file missing');
  stats.narration.seconds += d || 0; b.seconds += d || 0;
});
// story films
const films = k.stories.flatMap(s => Object.entries(s.films ?? {}).map(([l, f]) => ({ ...f, l, id: s.id })));
stats.films = { files: films.length, seconds: 0 };
await pool(films, 4, async f => {
  const file = path.join(PUB, f.file); if (!fs.existsSync(file)) return bad('film', f.file, 'missing file');
  const p = await probe(file); if (p.error) return bad('film', f.file, `cannot be decoded: ${p.error}`);
  const v = p.streams?.find(s => s.codec_type === 'video'), a = p.streams?.find(s => s.codec_type === 'audio'); const d = +p.format.duration; stats.films.seconds += d;
  if (!v || v.codec_name !== 'h264' || v.width !== 1920 || v.height !== 1080) bad('film', f.file, `video ${v?.codec_name} ${v?.width}×${v?.height}`);
  if (!a) bad('film', f.file, 'no sound');
  if (!f.subtitles) bad('film', f.file, 'no subtitle track'); else { const t = vttEnd(path.join(PUB, f.subtitles)); if (!t) bad('film', f.subtitles, 'not WebVTT'); else if (t.end > d + 1) bad('film', f.subtitles, `last cue ${t.end.toFixed(1)}s after the film ends (${d.toFixed(1)}s)`); else if (t.cues < 3) bad('film', f.subtitles, `${t.cues} cues`); }
});
// licensed video, recordings, beds
const vids = [...new Map(k.entities.flatMap(e => e.videos).map(v => [v.id, v])).values()], recs = [...new Map(k.entities.flatMap(e => e.recordings).map(r => [r.id, r])).values()];
const beds = [...new Set(k.stories.map(s => s.bed?.file).filter(Boolean))];
stats.video = vids.length; stats.recordings = recs.length; stats.beds = beds.length;
for (const v of vids) { const p = await probe(path.join(PUB, v.file)); if (p.error) bad('video', v.file, p.error); else if (!p.streams.find(s => s.codec_type === 'audio')) bad('video', v.file, 'no original sound'); if (!fs.existsSync(path.join(PUB, v.poster))) bad('video', v.poster, 'poster missing'); if (!v.licence || !v.creator || !v.sourceUrl) bad('video', v.file, 'credit incomplete'); }
for (const r of recs) { const p = await probe(path.join(PUB, r.file)); if (p.error) bad('recording', r.file, p.error); if (!r.licence || !(r.creator || r.recordist)) bad('recording', r.file, 'credit incomplete'); }
for (const b of beds) { const p = await probe(path.join(PUB, b)); if (p.error) bad('bed', b, p.error); else if (Math.abs(+p.format.duration - 90) > 1) bad('bed', b, `loop is ${p.format.duration}s`); }

// contact sheets: 4 frames from each film, 12 films per sheet, for a person to inspect
if (process.argv.includes('--frames')) {
  const dir = path.join(ROOT, 'reports/screens/films'); fs.mkdirSync(dir, { recursive: true }); const tmp = path.join(ROOT, 'build/film-frames'); fs.mkdirSync(tmp, { recursive: true });
  await pool(films, 3, async f => { const d = f.duration || 60; for (const [i, at] of [0.08, 0.35, 0.62, 0.9].entries()) { const o = path.join(tmp, `${f.l}-${f.id}-${i}.jpg`); if (!fs.existsSync(o)) await run('nice', ['-n', '10', 'ffmpeg', '-loglevel', 'error', '-y', '-ss', String(at * d), '-i', path.join(PUB, f.file), '-frames:v', '1', '-vf', 'scale=480:-1', o]).catch(() => bad('film', f.file, `no frame at ${(at * d).toFixed(1)}s`)); } });
  for (const l of [...new Set(films.map(f => f.l))]) { const list = films.filter(f => f.l === l); for (let i = 0; i < list.length; i += 12) {
    const part = list.slice(i, i + 12); const inputs = part.flatMap(f => [0, 1, 2, 3].map(j => path.join(tmp, `${f.l}-${f.id}-${j}.jpg`))).filter(fs.existsSync);
    await run('ffmpeg', ['-loglevel', 'error', '-y', ...inputs.flatMap(x => ['-i', x]), '-filter_complex', `${inputs.map((_, n) => `[${n}]`).join('')}xstack=inputs=${inputs.length}:layout=${inputs.map((_, n) => `${(n % 4) * 480}_${Math.floor(n / 4) * 270}`).join('|')}:fill=black`, '-frames:v', '1', path.join(dir, `${l}-${String(i / 12 + 1).padStart(2, '0')}.jpg`)]).catch(e => bad('sheet', `${l} ${i}`, String(e.stderr).slice(0, 160)));
  } }
}

const by = issues.reduce((a, x) => ((a[x.kind] = (a[x.kind] ?? 0) + 1), a), {});
fs.mkdirSync(path.join(ROOT, 'reports/qa'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/qa/media-validation.json'), JSON.stringify({ ran: new Date().toISOString(), stats, issues }, null, 1));
const h = x => (x / 3600).toFixed(1);
fs.writeFileSync(path.join(ROOT, 'reports/MEDIA_VALIDATION.md'), `# Media validation\n\nRun ${new Date().toISOString().slice(0, 10)} by \`node scripts/qa/media-validate.mjs\`. Every file is decoded with ffprobe; subtitles are parsed.\n\n| Media | Files | Hours |\n|---|---|---|\n| Narration clips | ${stats.narration.clips} | ${h(stats.narration.seconds)} |\n${Object.entries(stats.narration.byLang).sort().map(([l, b]) => `| · ${l} | ${b.clips} | ${h(b.seconds)} |`).join('\n')}\n| Story films | ${stats.films.files} | ${h(stats.films.seconds)} |\n| Licensed videos | ${stats.video} | |\n| Field recordings | ${stats.recordings} | |\n| Ambience beds in use | ${stats.beds} | |\n\n## Problems: ${issues.length}\n\n${issues.length ? `| Kind | File | Problem |\n|---|---|---|\n${issues.slice(0, 300).map(x => `| ${x.kind} | ${x.file} | ${x.msg} |`).join('\n')}` : 'None.'}\n${Object.keys(by).length ? `\nBy kind: ${Object.entries(by).map(([a, b]) => `${a} ${b}`).join(', ')}\n` : ''}`);
console.log(`narration ${stats.narration.clips} clips (${h(stats.narration.seconds)} h), films ${stats.films.files}, videos ${stats.video}, recordings ${stats.recordings}, beds ${stats.beds}; problems: ${issues.length}`, by);
