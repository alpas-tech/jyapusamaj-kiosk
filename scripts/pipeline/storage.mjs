// storage:report — measured device storage for every media profile and language package.
// Reads the files on disk (never estimates a size that can be measured) and writes reports/STORAGE_REPORT.md
// and build/storage.json. Projections for languages not yet produced use the measured mean of the existing
// narration packs and are labelled as projections.
import fs from 'node:fs';
import path from 'node:path';
import { P, ROOT, writeJSON, writeText, stage } from '../lib/common.mjs';

const MB = b => (b / 1e6).toFixed(b < 10e6 ? 1 : 0);
function size(dir, test = () => true) {
  let n = 0, files = 0; if (!fs.existsSync(dir)) return { bytes: 0, files: 0 };
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory() || (e.isSymbolicLink() && fs.statSync(f).isDirectory())) { const s = size(f, test); n += s.bytes; files += s.files; }
    else if (test(f)) { n += fs.statSync(f).size; files++; }
  }
  return { bytes: n, files };
}
const TARGET = ['new', 'ne', 'en', 'hi', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'es', 'de', 'fr', 'it', 'pt', 'ru', 'ar', 'th', 'bn', 'vi', 'nl', 'id'];
// zh-Hant reuses the Mandarin recordings (same speech, different script), so it has no narration folder of its own.
const VOICE_DIR = { 'zh-Hans': 'zh', 'zh-Hant': 'zh' };

export function storage() {
  return stage('storage:report', async () => {
    const m = path.join(P.public, 'media');
    const photos = d => size(path.join(m, 'photos'), f => f.endsWith(d));
    const parts = {
      app: size(path.join(ROOT, 'dist', 'assets')).bytes ? size(path.join(ROOT, 'dist', 'assets')) : { bytes: 0, files: 0 },
      fonts: size(path.join(P.public, 'fonts')),
      data: size(path.join(P.public, 'data'), f => !f.includes(`${path.sep}packs${path.sep}`)),
      photosSmallWebp: photos('-small.webp'), photosLargeWebp: photos('-large.webp'), photosMasterWebp: photos('-master.webp'),
      photosSmallJpg: photos('-small.jpg'), photosLargeJpg: photos('-large.jpg'), photosMasterJpg: photos('-master.jpg'),
      illustrations: size(path.join(m, 'illustrations')), map: size(path.join(m, 'map')), qr: size(path.join(m, 'qr')), beds: size(path.join(m, 'beds')),
      recordings: size(path.join(m, 'recordings')), video: size(path.join(m, 'video')),
    };
    const narration = {}, films = {}, packs = {};
    for (const d of fs.existsSync(path.join(m, 'narration')) ? fs.readdirSync(path.join(m, 'narration')) : []) narration[d] = size(path.join(m, 'narration', d));
    for (const d of fs.existsSync(path.join(m, 'films')) ? fs.readdirSync(path.join(m, 'films')) : []) films[d] = size(path.join(m, 'films', d));
    const pk = path.join(P.public, 'data', 'packs');
    for (const f of fs.existsSync(pk) ? fs.readdirSync(pk) : []) { const s = fs.statSync(path.join(pk, f)); packs[f.replace(/\.json$/, '')] = { bytes: s.isDirectory() ? size(path.join(pk, f)).bytes : s.size }; }
    const webpCount = parts.photosLargeWebp.files, jpgCount = parts.photosLargeJpg.files;
    const voiced = Object.entries(narration).filter(([l]) => !['new', 'en', 'ne'].includes(l)).map(([, v]) => v.bytes);
    const meanVoice = voiced.length ? voiced.reduce((a, b) => a + b, 0) / voiced.length : 0;
    const meanPack = Object.values(packs).filter(p => p.bytes > 100e3).map(p => p.bytes); const meanText = meanPack.length ? meanPack.reduce((a, b) => a + b, 0) / meanPack.length : 0;
    const B = k => parts[k].bytes;
    // The app ships both JPEG and WebP: the WebP is used where it exists, the JPEG is the fallback for missing WebP.
    const core = B('app') + B('fonts') + B('data') + B('illustrations') + B('map') + B('qr') + B('beds') + B('recordings');
    const photoAll = B('photosSmallWebp') + B('photosLargeWebp') + B('photosMasterWebp') + B('photosSmallJpg') + B('photosLargeJpg') + B('photosMasterJpg');
    const photoLow = B('photosSmallWebp') + B('photosSmallJpg'), photoBal = photoLow + B('photosLargeWebp') + B('photosLargeJpg');
    const nar = l => narration[VOICE_DIR[l] ?? l]?.bytes ?? null, film = l => films[l]?.bytes ?? 0;
    const lang = TARGET.map(l => ({ lang: l, text: l === 'new' || l === 'ne' || l === 'en' ? 0 : packs[l]?.bytes ?? null, narration: nar(l), film: film(l), shared: !!VOICE_DIR[l] && l !== 'zh-Hans' }));
    const coreLangs = ['new', 'ne', 'en'].reduce((a, l) => a + (nar(l) ?? 0), 0);
    const profiles = {
      low: core + photoLow + coreLangs, balanced: core + photoBal + coreLangs + B('video'), high: core + photoAll + coreLangs + B('video'),
      highWithFilms: core + photoAll + coreLangs + B('video') + film('en') + film('ne'),
    };
    const produced = lang.filter(x => x.narration !== null || x.lang === 'zh-Hant'), missing = lang.filter(x => x.narration === null && x.lang !== 'zh-Hant');
    const allPacks = produced.filter(x => !['new', 'ne', 'en'].includes(x.lang)).reduce((a, x) => a + (x.text ?? 0) + (x.shared ? 0 : x.narration ?? 0), 0);
    const projected = missing.length * (meanVoice + meanText);
    const out = { generated: new Date().toISOString(), parts, narration, films, packs, profiles, lang, meanVoice, meanText, webpCount, jpgCount, allPacks, projected, missing: missing.map(x => x.lang) };
    writeJSON(path.join(P.build, 'storage.json'), out);
    const row = (a, b, c = '') => `| ${a} | ${b} | ${c} |`;
    const md = [`# Device storage`, ``, `Generated ${out.generated.slice(0, 10)} by \`node scripts/run.mjs storage:report\` from the files on disk. Sizes in MB (10^6 bytes).`, ``,
      `## Profiles`, ``, `| Profile | MB | Contents |`, `|---|---|---|`,
      row('Low', MB(profiles.low), 'app, data, small photos, drawings, map, codes, beds, recordings, narration in Nepal Bhasa, Nepali and English'),
      row('Balanced', MB(profiles.balanced), 'Low + large photos + authentic video'),
      row('High', MB(profiles.high), 'Balanced + full-resolution photos'),
      row('High with rendered films', MB(profiles.highWithFilms), `High + the English and Nepali story films (${MB(film('en') + film('ne'))} MB)`),
      row('Each pack language', `about ${MB(meanVoice + meanText)}`, `measured mean of the produced packs: narration ${MB(meanVoice)} + text ${MB(meanText)}`),
      row('All produced pack languages', MB(allPacks), produced.filter(x => !['new', 'ne', 'en'].includes(x.lang)).map(x => x.lang).join(', ')),
      row(`Projection: the ${missing.length} languages not produced yet`, MB(projected), `${missing.map(x => x.lang).join(', ')} (projection from the measured mean, not a measurement)`),
      ``, `Story films are optional: the story player plays the same story in every language from the shared photographs, with that language's narration and subtitles, so a language needs no film of its own. Rendered films exist only for English and Nepali.`, ``,
      `## Parts`, ``, `| Part | MB | Files |`, `|---|---|---|`, ...Object.entries(parts).map(([k, v]) => `| ${k} | ${MB(v.bytes)} | ${v.files} |`), ``,
      `## Languages`, ``, `| Language | Text pack MB | Narration MB | Rendered films MB |`, `|---|---|---|---|`,
      ...lang.map(x => `| ${x.lang} | ${x.text === null ? 'not produced' : x.text === 0 ? 'in the core data' : MB(x.text)} | ${x.narration === null ? 'not produced' : MB(x.narration) + (x.shared ? ' (shared with zh-Hans)' : '')} | ${x.film ? MB(x.film) : '—'} |`), ``,
      `## Findings`, ``,
      `- Photos are stored twice, as JPEG and WebP (${MB(photoAll)} MB in all). ${webpCount} of ${jpgCount} photos have WebP files; the others show the JPEG. On the kiosk (Android WebView, which decodes WebP) the JPEGs are needed only where WebP is missing, so generating the missing WebP files and leaving the JPEGs out of the device image would save about ${MB(B('photosSmallJpg') + B('photosLargeJpg') + B('photosMasterJpg'))} MB.`,
      `- The rendered films are ${MB(film('en') + film('ne'))} MB, more than everything else together, and every re-render adds the same amount again to the git history.`,
      ``].join('\n');
    writeText(path.join(P.reports, 'STORAGE_REPORT.md'), md);
    console.log(`  low ${MB(profiles.low)} MB · balanced ${MB(profiles.balanced)} · high ${MB(profiles.high)} · with films ${MB(profiles.highWithFilms)}; packs ${MB(allPacks)}; projected ${MB(projected)} for ${missing.length} more languages`);
  });
}
