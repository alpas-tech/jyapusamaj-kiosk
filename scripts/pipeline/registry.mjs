// media:registry — the directive-3 registries, derived (never hand-edited) from the production manifests, so every
// claim in them traces to a file on disk:
//   MEDIA_SOURCE_REGISTRY   where media came from, how it was accessed, what was searched/rejected/blocked
//   MEDIA_LICENSE_REGISTRY  every licence in use with its permissions/obligations, and the assets under it
//   MEDIA_AUTHENTICITY_REGISTRY  authenticity class of every bundled media asset
//   TOPIC_MEDIA_MAPPING     traceability: research sources → topic → media → narration → story/film → screen route
//   IMAGE_MANIFEST / VIDEO_MANIFEST / AUDIO_MANIFEST   per-file technical records (bytes, sha256, dimensions, checks)
//   MEDIA_COVERAGE_REPORT.json  per-topic required-vs-present media, by category, with honest status values
// Asset folders: the directive's assets/{authentic,generated,processed} classes map onto public/media as documented in
// MEDIA_SOURCE_REGISTRY.layout (originals that may be kept are under production/audio-src; images are stored as the
// licensed processed derivatives, with the original URL recorded per asset).
import fs from 'node:fs';
import path from 'node:path';
import { P, readJSON, writeJSON, stage } from '../lib/common.mjs';

const M = (f, fb) => readJSON(path.join(P.manifests, f), fb);
const B = (f, fb) => readJSON(path.join(P.build, f), fb);
const pub = f => path.join(P.public, f);
const size = f => (fs.existsSync(pub(f)) ? fs.statSync(pub(f)).size : null);

// Licence permissions. "Public domain" items on Commons are PD in their source country/US as stated on the file page.
function licenceInfo(l) {
  const s = String(l ?? '');
  if (/^CC0|public.?domain|Public Domain Mark/i.test(s)) return { family: /Mark/i.test(s) ? 'PDM 1.0' : /CC0/i.test(s) ? 'CC0 1.0' : 'Public domain', commercial: true, modification: true, redistribution: true, attribution: false, shareAlike: false };
  if (/BY-NC/i.test(s)) return { family: s, commercial: false, modification: !/ND/i.test(s), redistribution: true, attribution: true, shareAlike: /SA/i.test(s) };
  if (/BY-SA/i.test(s)) return { family: s.replace(/\s*\(.*$/, ''), commercial: true, modification: true, redistribution: true, attribution: true, shareAlike: true };
  if (/CC BY/i.test(s)) return { family: s.replace(/\s*\(.*$/, ''), commercial: true, modification: true, redistribution: true, attribution: true, shareAlike: false };
  if (/Apache-2\.0/i.test(s)) return { family: 'Apache-2.0', commercial: true, modification: true, redistribution: true, attribution: true, shareAlike: false };
  if (/Project/i.test(s)) return { family: 'Project original (CC0)', commercial: true, modification: true, redistribution: true, attribution: false, shareAlike: false };
  return { family: s || 'unknown', commercial: null, modification: null, redistribution: null, attribution: null, shareAlike: null };
}

export function registry() {
  return stage('media:registry', async () => {
    const PH = B('photos.json', { photos: {}, byEntity: {} });
    const CHK = B('image-checks.json', {});
    const prov = M('MEDIA_PROVENANCE.json', { gaps: [] });
    const narr = M('NARRATION_MANIFEST.json', { clips: [] });
    const subs = M('SUBTITLE_MANIFEST.json', { lowConfidence: [] });
    const audioLic = M('AUDIO_LICENSING.json', { beds: [], licensedRecordings: [] });
    const assets = M('ASSET_MANIFEST.json', { assets: [] });
    const storyM = M('STORY_MANIFEST.json', { stories: [] });
    const refs = readJSON(path.join(P.staging, 'media-references.json'), { searches: [], researchOnly: [], rejected: [], blockedOnCredentials: [] });
    const K = readJSON(path.join(P.public, 'data/knowledge.json'));
    const AV = M('AUTHENTIC_VIDEO.json', { videos: [] }).videos;
    const today = new Date().toISOString().slice(0, 10);

    // ---------------- images
    const shaGroups = {};
    for (const [id, c] of Object.entries(CHK)) (shaGroups[c.sha256Large] ??= []).push(id);
    const images = Object.values(PH.photos).map(r => {
      const c = CHK[r.id] ?? null; const L = licenceInfo(r.licence);
      const long = Math.max(r.width, r.height);
      const group = c ? shaGroups[c.sha256Large].filter(x => x !== r.id && PH.photos[x]) : [];
      return {
        id: r.id, entityId: r.entityId, role: r.role, scene: r.scene ?? null, kind: r.kind ?? 'photograph', caption: r.caption,
        width: r.width, height: r.height, files: c?.files ?? r.files, depth: r.depth ?? null,
        checks: c ? { dhash: c.dhash, sharpness: c.sharpness, meanLuma: c.meanLuma, clippedDark: c.clippedDark, clippedLight: c.clippedLight,
          lowResolution: long < 1200, soft: c.sharpness < 60, sameFileAs: group } : null,
        source: r.source, sourceUrl: r.sourceUrl, originalUrl: r.originalUrl, creator: r.creator, licence: r.licence, licenceFamily: L.family,
        downloaded: r.downloaded, modifications: [...(r.modifications ?? []), ...(c ? ['WebP derivatives (same pixels)'] : []), ...(r.depth ? ['depth map for on-screen parallax (labelled "animated")'] : [])],
      };
    });
    const qualityNotes = {
      lowResolution: images.filter(i => i.checks?.lowResolution).map(i => i.id),
      soft: images.filter(i => i.checks?.soft).map(i => i.id),
      sameFileReuse: Object.values(shaGroups).filter(g => g.length > 1),
      thresholds: 'lowResolution: long side < 1200 px (shown, never upscaled); soft: Laplacian variance < 60 on a 1024-px copy — a heuristic flag for human review, not a verdict. sameFileReuse: one Commons file used by several topics/scenes (intentional; packaged once via hard links).',
    };
    writeJSON(path.join(P.manifests, 'IMAGE_MANIFEST.json'), { generated: today, count: images.length, qualityNotes, images });

    // ---------------- video (story films)
    const films = [];
    for (const l of ['new', 'ne', 'en']) {
      const dir = path.join(P.media, 'films', l); if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
        const m = readJSON(path.join(dir, f)); if (!fs.existsSync(pub(m.file))) continue;
        films.push({ id: m.id, lang: l, file: m.file, subtitles: fs.existsSync(pub(m.file.replace(/\.mp4$/, '.vtt'))) ? m.file.replace(/\.mp4$/, '.vtt') : null,
          bytes: size(m.file), duration: m.duration, width: m.width, height: m.height, codec: 'H.264 High@4.1 CRF 23 (≤4.5 Mb/s) + AAC',
          scenes: m.scenes, photographs: m.photographs, artworks: m.artworks, museumObjects: m.museumObjects ?? 0, reconstructions: m.reconstructions, bed: m.bed,
          authenticity: 'original-production-from-licensed-photographs', narration: `synthetic (${l})` });
      }
    }
    writeJSON(path.join(P.manifests, 'VIDEO_MANIFEST.json'), { generated: today,
      _note: 'authenticFootage: licensed third-party video, unedited apart from transcoding and audio level-matching. films: original story productions assembled from the licensed photographs in IMAGE_MANIFEST, with synthetic narration; photographs move only by whole-picture pan and zoom.',
      authenticFootage: AV.map(v => ({ id: v.id, entityIds: v.entityIds, file: v.file, poster: v.poster, bytes: v.bytes, ...v.processing, creator: v.creator, licence: v.licence, sourceUrl: v.sourceUrl, originalFile: v.originalFile, originalSha256: v.originalSha256, authenticity: v.authenticity })), films, totals: Object.fromEntries(['new', 'ne', 'en'].map(l => [l, { films: films.filter(x => x.lang === l).length, minutes: +(films.filter(x => x.lang === l).reduce((s, x) => s + x.duration, 0) / 60).toFixed(1), bytes: films.filter(x => x.lang === l).reduce((s, x) => s + (x.bytes ?? 0), 0) }])) });

    // ---------------- audio
    const low = new Set((subs.lowConfidence ?? []).map(x => `${x.lang}/${x.id}`));
    const audio = {
      narration: narr.clips.map(c => ({ id: c.id, lang: c.lang, file: c.file, bytes: size(c.file), duration: c.duration, engine: c.engine, modelLicence: c.modelLicence,
        voice: c.voice?.character ?? null, loudness: c.loudness, charsPerSec: c.charsPerSec, alignment: low.has(`${c.lang}/${c.id}`) ? 'low-confidence' : 'aligned',
        authenticity: c.label === 'recorded-voice' ? 'human-recording-with-consent' : 'synthetic-speech', speaker: c.speaker ?? null, label: c.label })),
      beds: audioLic.beds.map(b => ({ ...b, bytes: size(b.file), authenticity: 'original-synthetic-ambient' })),
      fieldRecordings: audioLic.licensedRecordings.map(r => ({ id: r.id, entityIds: r.entityIds, file: r.file, bytes: size(r.file), duration: r.duration, place: r.place, recorded: r.recorded,
        recordist: r.recordist, licence: r.licence, processing: r.processing, originalFile: r.originalFile, originalSha256: r.originalSha256, authenticity: r.authenticity })),
      instrumentRecordings: [], humanPronunciations: [],
    };
    writeJSON(path.join(P.manifests, 'AUDIO_MANIFEST.json'), { generated: today,
      _note: 'All narration is synthetic speech and is labelled so on screen. Authentic recordings: only those in fieldRecordings. No licensed recordings of Newar instruments or human Nepal Bhasa pronunciation were found; those lists are empty by fact, not by omission.', ...audio });

    // ---------------- licences
    const lic = {};
    const addL = (l, kind, id) => { const L = licenceInfo(l); (lic[L.family] ??= { ...L, labels: new Set(), assets: { image: [], audio: [], model: [] } }); lic[L.family].labels.add(l); lic[L.family].assets[kind].push(id); };
    images.forEach(i => addL(i.licence, 'image', i.id));
    audio.fieldRecordings.forEach(r => addL(r.licence, 'audio', r.id));
    AV.forEach(v => addL(v.licence, 'audio', v.id)); // video with soundtrack
    audio.beds.forEach(b => addL(b.licence, 'audio', b.id));
    const engines = {};
    for (const c of narr.clips) (engines[`${c.engine}|${c.modelLicence}`] ??= []).push(`${c.lang}/${c.id}`);
    for (const [k, ids] of Object.entries(engines)) { const [engine, l] = k.split('|'); const L = licenceInfo(l); (lic[`model:${engine}`] = { ...L, family: l, engine, labels: new Set([l]), assets: { image: [], audio: ids, model: [engine] } }); }
    const obligations = {
      'CC BY-SA': 'Credit creator + licence on screen (Credit line) and in the About screen; adapted derivatives (resized, WebP, film frames) are distributed under the same licence.',
      'CC BY': 'Credit creator + licence on screen and in the About screen.',
      'CC-BY-NC-4.0': 'NON-COMMERCIAL: the Nepal Bhasa narration produced with this model may not be used commercially. A public/commercial deployment needs a commercially licensed Nepal Bhasa voice or human recordings.',
    };
    writeJSON(path.join(P.manifests, 'MEDIA_LICENSE_REGISTRY.json'), { generated: today,
      _note: 'Permissions as granted by each licence text. Attribution is rendered for every image (Credit line) and every recording; nothing whose licence could not be established is bundled.',
      licences: Object.entries(lic).map(([family, v]) => ({ family, labels: [...v.labels], commercial: v.commercial, modification: v.modification, redistribution: v.redistribution,
        attributionRequired: v.attribution, shareAlike: v.shareAlike, engine: v.engine ?? null, obligation: Object.entries(obligations).find(([k]) => (v.engine ? v.family : family).includes(k))?.[1] ?? null,
        counts: { images: v.assets.image.length, audio: v.assets.audio.length }, assets: v.assets })),
      problems: images.filter(i => !i.licence || !i.sourceUrl).map(i => i.id) });

    // ---------------- authenticity
    const cls = {};
    const addC = (c, id) => (cls[c] ??= []).push(id);
    images.forEach(i => addC(i.kind === 'artwork' ? 'reproduction-of-artwork' : i.kind === 'object' ? 'museum-object-photograph' : 'authentic-photograph', i.id));
    images.filter(i => i.depth).forEach(i => addC('authentic-photograph-shown-with-depth-parallax (modified display, labelled)', i.id));
    audio.fieldRecordings.forEach(r => addC('authentic-field-recording', r.id));
    AV.forEach(v => addC('authentic-video', v.id));
    audio.narration.forEach(n => addC(`synthetic-speech:${n.lang}`, `${n.lang}/${n.id}`));
    audio.beds.forEach(b => addC('original-synthetic-ambient', b.id));
    films.forEach(f => addC('original-production-from-licensed-photographs', `${f.lang}/${f.id}`));
    assets.assets.forEach(a => addC('programmatic-illustration (labelled reconstruction)', a.id));
    writeJSON(path.join(P.manifests, 'MEDIA_AUTHENTICITY_REGISTRY.json'), { generated: today,
      classes: {
        'authentic-photograph': 'Unaltered documentary photograph (resized/re-encoded only).',
        'authentic-photograph-shown-with-depth-parallax (modified display, labelled)': 'Same photograph displayed with depth-based motion; labelled "animated photograph" wherever it moves.',
        'reproduction-of-artwork': 'Photograph of a painting/manuscript; credited as an artwork reproduction; never animated.',
        'museum-object-photograph': 'Museum studio photograph of a historical object (CC0 open access); credited as such; never animated.',
        'authentic-field-recording': 'Real recording made on location; level-matched only (processing recorded per file).',
        'authentic-video': 'Licensed footage of a real event; transcoded and level-matched only, never edited or retimed.',
        'synthetic-speech:*': 'Text-to-speech narration; labelled "synthetic voice"; never presented as a human recording.',
        'original-synthetic-ambient': 'Project-made ambient bed; labelled; not traditional music.',
        'original-production-from-licensed-photographs': 'Story film assembled from the licensed photographs with synthetic narration; credits burned in.',
        'programmatic-illustration (labelled reconstruction)': 'SVG illustration generated by code; labelled "reconstruction".',
        'ai-generated-image': 'None used.',
      },
      counts: Object.fromEntries(Object.entries(cls).map(([k, v]) => [k, v.length])), assets: cls });

    // ---------------- topic mapping + coverage
    const filmBy = {}; films.forEach(f => (filmBy[f.id] ??= {})[f.lang] = f.file);
    const gapBy = {}; (prov.gaps ?? []).forEach(g => (gapBy[g.entityId] ??= []).push(g));
    const sceneIds = new Set(Object.values(PH.byEntity).flatMap(b => Object.values(b.scenes ?? {})));
    // category-specific media the directive asks for (beyond photo + narration + subtitles for every topic)
    const NEEDS = { instruments: ['instrument-recording'], music: ['music-recording'], dances: ['video'], festivals: ['video'], language: ['human-pronunciation'],
      scripts: ['manuscript-or-inscription-image'], food: [], clothing: [], architecture: [], 'heritage-sites': [] };
    const topics = K.entities.map(e => {
      const st = storyM.stories.find(s => s.entityId === e.id);
      const pb = PH.byEntity[e.id] ?? {};
      const photosAll = [pb.hero, ...(pb.gallery ?? []), ...Object.values(pb.scenes ?? {})].filter(Boolean);
      const voice = Object.fromEntries(['new', 'ne', 'en'].map(l => [l, e.voice?.[l] ? { file: e.voice[l].audio, subtitles: !!e.voice[l].timing } : null]));
      const have = {
        photo: photosAll.some(id => (PH.photos[id]?.kind ?? 'photograph') === 'photograph') ? 'authentic' : photosAll.length ? 'artwork-or-object-only' : (gapBy[e.id] ? 'gap-documented' : 'missing'),
        narration: Object.fromEntries(['new', 'ne', 'en'].map(l => [l, voice[l] ? 'synthetic' : 'missing'])),
        subtitles: Object.fromEntries(['new', 'ne', 'en'].map(l => [l, voice[l]?.subtitles ? 'aligned' : voice[l] ? 'not-aligned' : 'missing'])),
        story: st ? (Object.keys(filmBy[st.id] ?? {}).length ? `film:${Object.keys(filmBy[st.id]).join(',')}` : 'interactive-only') : 'none',
        audio: (e.recordings ?? []).length ? 'authentic-field-recording' : (e.videos ?? []).length ? 'authentic (video soundtrack)' : 'none',
        video: (e.videos ?? []).length ? 'authentic' : 'none (no licensed footage)',
      };
      const required = ['photo', 'narration', 'subtitles', ...(NEEDS[e.category] ?? [])];
      const missing = [];
      if (!['authentic'].includes(have.photo)) missing.push(`photo (${have.photo})`);
      for (const n of NEEDS[e.category] ?? []) {
        if (n === 'video' && !(e.videos ?? []).length) missing.push('authentic video');
        if ((n === 'instrument-recording' || n === 'music-recording') && !(e.videos ?? []).length) missing.push(`${n.replace('-', ' ')} (none licensed)`);
        if (n === 'human-pronunciation') missing.push('human Nepal Bhasa pronunciation (synthetic only)');
        if (n === 'manuscript-or-inscription-image' && !photosAll.length) missing.push('manuscript/inscription image');
      }
      return {
        id: e.id, category: e.category, title: e.title.en, route: `#/topic/${e.id}`,
        sources: e.sources, hero: pb.hero ?? null, gallery: pb.gallery ?? [], sceneImages: pb.scenes ?? {}, recordings: (e.recordings ?? []).map(r => r.id),
        videos: (e.videos ?? []).map(v => v.id), illustration: e.illustration, narration: voice, story: st ? { id: st.id, route: st.route, films: filmBy[st.id] ?? {} } : null,
        gaps: (gapBy[e.id] ?? []).map(g => g.reason), coverage: have, required, missing,
      };
    });
    writeJSON(path.join(P.manifests, 'TOPIC_MEDIA_MAPPING.json'), { generated: today,
      _note: 'Traceability per topic: research source ids (see public/data/knowledge.json sources) → topic → images (IMAGE_MANIFEST ids) / recordings → narration per language → story and films → kiosk route.',
      topics: topics.map(({ coverage, required, missing, ...t }) => t) });

    const count = (f) => topics.filter(f).length;
    const byCat = {};
    for (const t of topics) { const c = (byCat[t.category] ??= { topics: 0, authenticPhoto: 0, gapDocumented: 0, narrationNew: 0, narrationNe: 0, narrationEn: 0, film: 0, authenticAudio: 0, authenticVideo: 0 });
      c.topics++; if (t.coverage.photo === 'authentic') c.authenticPhoto++; if (t.coverage.photo === 'gap-documented') c.gapDocumented++;
      if (t.narration.new) c.narrationNew++; if (t.narration.ne) c.narrationNe++; if (t.narration.en) c.narrationEn++; if (t.coverage.story.startsWith('film')) c.film++;
      if (t.recordings.length || t.videos.length) c.authenticAudio++; if (t.videos.length) c.authenticVideo++; }
    const report = {
      generated: today, topics: topics.length,
      totals: {
        authenticPhoto: count(t => t.coverage.photo === 'authentic'), artworkOrObjectOnly: count(t => t.coverage.photo === 'artwork-or-object-only'),
        photoGapDocumented: count(t => t.coverage.photo === 'gap-documented'), photoMissingUndocumented: count(t => t.coverage.photo === 'missing'),
        narration: { new: count(t => t.narration.new), ne: count(t => t.narration.ne), en: count(t => t.narration.en) },
        subtitlesAligned: { new: count(t => t.coverage.subtitles.new === 'aligned'), ne: count(t => t.coverage.subtitles.ne === 'aligned'), en: count(t => t.coverage.subtitles.en === 'aligned') },
        storiesWithFilm: { new: films.filter(f => f.lang === 'new').length, ne: films.filter(f => f.lang === 'ne').length, en: films.filter(f => f.lang === 'en').length },
        authenticAudio: count(t => t.recordings.length || t.videos.length), authenticVideo: count(t => t.videos.length), humanPronunciation: 0, instrumentRecordings: count(t => t.category === 'instruments' && t.videos.length),
        images: images.length, lowResolutionImages: qualityNotes.lowResolution.length, softImages: qualityNotes.soft.length, sameFileReuseGroups: qualityNotes.sameFileReuse.length,
      },
      byCategory: byCat,
      requirementStatus: [
        { requirement: 'Authentic photograph per topic', status: `${count(t => t.coverage.photo === 'authentic')}/${topics.length}`, complete: count(t => t.coverage.photo === 'authentic') === topics.length },
        { requirement: 'Authentic video (festivals, dances, music)', status: `${AV.length} licensed clip(s) on ${count(t => t.videos.length)} topics; festival and dance footage: none licensed`, complete: false },
        { requirement: 'Instrument / music recordings', status: `${count(t => ['instruments', 'music'].includes(t.category) && t.videos.length)} of ${count(t => ['instruments', 'music'].includes(t.category))} music/instrument topics have authentic footage with sound`, complete: false },
        { requirement: 'Human Nepal Bhasa pronunciation', status: 'none available (no Lingua Libre "new" category); synthetic MMS voice only, labelled', complete: false },
        { requirement: 'Authentic soundscape', status: `${audio.fieldRecordings.length} field recording(s)`, complete: false },
        { requirement: 'Narration in all three languages', status: `new ${count(t => t.narration.new)}, ne ${count(t => t.narration.ne)}, en ${count(t => t.narration.en)} of ${topics.length}`, complete: count(t => t.narration.new && t.narration.ne && t.narration.en) === topics.length },
        { requirement: 'Licence + provenance for every bundled asset', status: `${images.filter(i => i.licence && i.sourceUrl).length}/${images.length} images; ${audio.fieldRecordings.length} recordings`, complete: images.every(i => i.licence && i.sourceUrl) },
      ],
      perTopic: topics.map(t => ({ id: t.id, category: t.category, coverage: t.coverage, missing: t.missing })),
    };
    writeJSON(path.join(P.manifests, 'MEDIA_COVERAGE_REPORT.json'), report);

    // ---------------- sources
    const srcCount = {}; images.forEach(i => srcCount[i.source] = (srcCount[i.source] ?? 0) + 1);
    writeJSON(path.join(P.manifests, 'MEDIA_SOURCE_REGISTRY.json'), { generated: today,
      sources: [
        { id: 'wikimedia-commons', name: 'Wikimedia Commons', access: 'MediaWiki API (imageinfo, extmetadata), standard thumbnail sizes, sequential with back-off', terms: 'https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia', images: srcCount['Wikimedia Commons'] ?? 0 },
        { id: 'aic', name: 'Art Institute of Chicago', access: 'Public API api.artic.edu + IIIF; only is_public_domain works', terms: 'https://www.artic.edu/open-access/open-access-images', images: srcCount['Art Institute of Chicago'] ?? 0 },
        { id: 'cma', name: 'Cleveland Museum of Art', access: 'Open Access API (cc0=1)', terms: 'https://www.clevelandart.org/open-access', images: srcCount['Cleveland Museum of Art'] ?? 0 },
        { id: 'internet-archive', name: 'Internet Archive (radio aporee ::: maps collection)', access: 'advancedsearch + metadata API; direct download of the original file', terms: 'https://archive.org/about/terms.php', audio: audio.fieldRecordings.length },
        { id: 'wellcome', name: 'Wellcome Collection', access: 'Catalogue API + IIIF; PDM / CC0 / CC BY only', terms: 'https://wellcomecollection.org/pages/terms-and-conditions', images: srcCount['Wellcome Collection'] ?? 0 },
        { id: 'commons-video', name: 'Wikimedia Commons (video)', access: 'category listing + imageinfo; original file download', terms: 'https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia', videos: AV.length },
        { id: 'project', name: 'Project-generated', access: 'local generators (TTS models, tools/ambient.py, scripts/lib/illustrate.mjs, tools/film.py)', narration: narr.clips.length, beds: audio.beds.length, illustrations: assets.assets.length, films: films.length },
      ],
      layout: {
        'assets/authentic/*': 'public/media/photos/<topic>/ (licensed photographs, artwork reproductions, museum objects — processed derivatives; original URL per asset in IMAGE_MANIFEST) and public/media/recordings/ (field recordings; untouched originals in production/audio-src/recordings/)',
        'assets/generated/*': 'public/media/narration/<lang>/ (synthetic speech + timing/VTT), public/media/beds/ (synthetic ambience), public/media/illustrations/ (programmatic reconstructions)',
        'assets/processed/*': 'public/media/films/<lang>/ (story films + VTT), *-depth.png (depth maps), *.webp (WebP derivatives)',
      },
      searches: refs.searches, researchOnly: refs.researchOnly, rejected: refs.rejected, blockedOnCredentials: refs.blockedOnCredentials });

    console.log(`  images ${images.length} (low-res ${qualityNotes.lowResolution.length}, soft ${qualityNotes.soft.length}, reuse groups ${qualityNotes.sameFileReuse.length}); films ${films.length}; narration ${narr.clips.length}; field recordings ${audio.fieldRecordings.length}`);
    console.log(`  coverage: authentic photo ${report.totals.authenticPhoto}/${topics.length}; authentic video ${report.totals.authenticVideo} topics; instrument footage ${report.totals.instrumentRecordings}; human pronunciation ${report.totals.humanPronunciation}`);
  });
}
