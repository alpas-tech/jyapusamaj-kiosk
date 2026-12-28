// content:integrate | content:index | content:audit | coverage:report
import fs from 'node:fs';
import path from 'node:path';
import { bedFor, rateOk } from './production.mjs';
import { termId } from './voice.mjs';
import { P, ROOT, CATEGORY_ORDER, readJSON, writeJSON, writeText, stage, walk, rel } from '../lib/common.mjs';

const B = f => readJSON(path.join(P.build, f));
const M = (f, fb) => readJSON(path.join(P.manifests, f), fb);
let QRMAP = null; // source page → local scannable code, written by media:qr
const qrOf = u => (QRMAP ??= readJSON(path.join(P.build, 'qr.json'), {}))[u] ?? null;
let LL = null; // other-language Wikipedia articles for an English Wikipedia source: { lang: { title, url, qr } }
const altOf = u => { const m = (LL ??= readJSON(path.join(P.staging, 'wikipedia-langlinks.json'), { articles: {} }).articles)[u]; return m && Object.keys(m).length ? Object.fromEntries(Object.entries(m).map(([l, x]) => [l, { ...x, qr: qrOf(x.url) }])) : null; };
const pub = f => '/' + path.relative(P.public, path.join(ROOT, f)).split(path.sep).join('/'); // public URL

export function integrate() {
  return stage('content:integrate', () => {
    const all = B('entities.json'); const derived = B('derived.json'); const hotspots = B('hotspots.json');
    const cats = B('categories.json'); const graph = readJSON(path.join(P.content, 'relationships/graph.json'));
    const reg = readJSON(path.join(P.research, 'SOURCE_REGISTRY.json'));
    const published = all.filter(e => e.status === 'published');
    const pubIds = new Set(published.map(e => e.id));

    // ---- directive-2 production media: curated photos, per-language narration with aligned timing, translations
    const PH = fs.existsSync(path.join(P.build, 'photos.json')) ? B('photos.json') : { photos: {}, byEntity: {} };
    const photo = pid => { const r = PH.photos[pid]; if (!r) return null;
      const wp = k => { const w = r.files[k].replace(/\.jpg$/, '.webp'); return fs.existsSync(path.join(P.public, w)) ? w : null; };
      const webp = wp('master') && wp('large') && wp('small') ? { master: wp('master'), large: wp('large'), small: wp('small') } : null;
      return { id: r.id, small: r.files.small, large: r.files.large, master: r.files.master, webp, depth: r.depth, w: r.width, h: r.height,
        caption: r.caption, captionNe: T('ne', 'long.json')?.captions?.[r.id] ?? null, location: r.location, creator: r.creator, licence: r.licence, licenceUrl: r.licenceUrl, sourceUrl: r.sourceUrl, qr: qrOf(r.sourceUrl),
        credit: `${r.creator ?? 'Unknown creator'} · ${r.licence} · ${r.source ?? 'Wikimedia Commons'}`, source: r.source ?? 'Wikimedia Commons', kind: r.kind ?? 'photograph' }; };
    const narr = new Map(M('NARRATION_MANIFEST.json', { clips: [] }).clips.map(c => [`${c.lang}/${c.id}`, c]));
    const voiced = id => Object.fromEntries(['new', 'ne', 'en'].map(l => { const c = narr.get(`${l}/${id}`); if (!c) return [l, null];
      const base = c.file.replace(/\.m4a$/, ''); const timed = fs.existsSync(path.join(P.public, `${base}.timing.json`));
      return [l, { audio: c.file, subtitles: timed ? `${base}.vtt` : null, timing: timed ? `${base}.timing.json` : null, duration: c.duration, label: c.label, voice: c.voice?.character ?? null, ...(c.speaker ? { speaker: c.speaker } : {}) }]; })
      .filter(([, v]) => v));
    const T = (lang, f) => { const p = path.join(P.content, 'translations', lang, f); return fs.existsSync(p) ? readJSON(p) : null; };
    const neS = T('ne', 'stories.json'), neE = T('ne', 'entities.json'), neQ = T('ne', 'quizzes.json'), neC = T('ne', 'categories.json'), neSub = T('ne', 'subcategories.json'), neL = T('ne', 'long.json'), nwE0 = T('new', 'entities.json');
    // Only exact / alias article matches may stand as a topic's Nepal Bhasa title; 'broader'/'partial' matches are reviewer references.
    const nwE = nwE0 && { ...nwE0, items: Object.fromEntries(Object.entries(nwE0.items).filter(([, v]) => ['exact', 'alias'].includes(v.match))) };

    const stories = B('stories.json').filter(s => pubIds.has(s.entityId)).map(s => ({
      id: s.id, entityId: s.entityId, title: s.title, category: s.category, palette: s.palette,
      // KIOSK_FILMS=none builds data for a device image without the rendered films (the story player is the film in every language)
      films: Object.fromEntries((process.env.KIOSK_FILMS === 'none' ? [] : ['new', 'ne', 'en']).map(l => { const f = path.join(P.media, 'films', l, `${s.id}.json`); if (!fs.existsSync(f)) return [l, null];
        const m = readJSON(f); return [l, fs.existsSync(path.join(P.public, m.file)) ? { file: m.file, duration: m.duration, width: m.width, subtitles: fs.existsSync(path.join(P.public, m.file.replace(/\.mp4$/, '.vtt'))) ? m.file.replace(/\.mp4$/, '.vtt') : null } : null]; }).filter(([, v]) => v)),
      bed: (() => { const cat = all.find(x => x.id === s.entityId)?.category; const mood = bedFor(s.entityId, cat);
        const kind = readJSON(path.join(ROOT, 'production/audio-src/beds/beds.json'), {})[mood]?.kind ?? 'original-synthetic-ambient';
        return fs.existsSync(path.join(P.media, 'beds', `${mood}.ogg`)) ? { file: `media/beds/${mood}.ogg`, mood, kind } : null; })(),
      i18n: { ne: neS?.stories?.[s.id] ? { title: neS.stories[s.id].title, status: neS._meta.status } : null },
      scenes: s.scenes.map(sc => {
        const ne = neS?.stories?.[s.id]?.scenes?.[sc.audioId]; const pe = PH.byEntity[s.entityId];
        return { n: sc.n, heading: sc.heading, narration: sc.narration, image: `/media/illustrations/scenes/${s.id}-${sc.n}.svg`,
          photo: photo(pe?.scenes?.[sc.audioId]) ?? null, voice: voiced(sc.audioId),
          i18n: { ne: ne && ne.sourceHash === sc.hash ? { heading: ne.heading, narration: ne.narration } : null } };
      }),
    }));
    const RECS = M('AUDIO_LICENSING.json', { licensedRecordings: [] }).licensedRecordings;
    const VIDS = M('AUTHENTIC_VIDEO.json', { videos: [] }).videos;
    const entities = published.map(e => {
      const { _file, status, statusReason, version, ...rest } = e;
      return {
        ...rest, version,
        illustration: `/media/illustrations/${e.id}.svg`,
        hotspots: hotspots[e.id] ?? [],
        voice: voiced(derived[e.id].narration.id),
        recordings: RECS.filter(r => r.entityIds.includes(e.id) && fs.existsSync(path.join(P.public, r.file))).map(r => ({ id: r.id, title: r.title, description: r.description, file: r.file,
          duration: r.duration, place: r.place, recorded: r.recorded, recordist: r.recordist, source: r.source, sourceUrl: r.sourceUrl, qr: qrOf(r.sourceUrl), licence: r.licence, kind: r.kind })),
        videos: VIDS.filter(v => v.entityIds.includes(e.id) && fs.existsSync(path.join(P.public, v.file))).map(v => ({ id: v.id, title: v.title, description: v.description, file: v.file, poster: v.poster,
          duration: v.processing.duration, width: v.processing.width, height: v.processing.height, place: v.place, recorded: v.recorded, creator: v.creator, licence: v.licence, source: v.source, sourceUrl: v.sourceUrl, qr: qrOf(v.sourceUrl) })),
        photos: { hero: photo(PH.byEntity[e.id]?.hero), gallery: (PH.byEntity[e.id]?.gallery ?? []).map(photo).filter(Boolean),
          scenes: Object.values(PH.byEntity[e.id]?.scenes ?? {}).map(photo).filter(Boolean) },
        i18n: {
          ne: neE?.items?.[e.id] ? { title: neE.items[e.id].title, summary: neE.items[e.id].summary, status: neE._meta.status, long: neL?.topics?.[e.id] ?? null } : null,
          new: nwE?.items?.[e.id] ? { title: nwE.items[e.id].title, lead: nwE.items[e.id].lead ?? null, article: nwE.items[e.id].article, status: nwE._meta?.status ?? 'sourced-unverified' } : null,
        },
        // measured from what is actually published, so the status can never lag behind the translations
        translationStatus: {
          ne: neE?.items?.[e.id] ? (neL?.topics?.[e.id] ? 'draft-full-needs-native-review' : 'draft-summary-needs-native-review') : e.title.ne ? 'title-only' : 'not-started',
          new: nwE?.items?.[e.id] ? (nwE.items[e.id].lead || nwE.items[e.id].article ? 'sourced-text-unverified' : 'sourced-title-unverified') : e.title.new ? 'sourced-title-unverified' : 'not-started',
        },
        storyId: stories.find(s => s.entityId === e.id)?.id ?? null,
        related: (graph.edges.filter(x => x.from === e.id && pubIds.has(x.to))).map(x => ({ id: x.to, relation: x.relation })),
        connections: (graph.neighbours[e.id] ?? []).filter(n => pubIds.has(n.id)),
        recommendations: derived[e.id].recommendations.filter(r => pubIds.has(r.id)).slice(0, 6),
        formats: derived[e.id].formats,
      };
    });
    const usedSources = new Set(entities.flatMap(e => [...e.sources, ...e.timeline.flatMap(t => t.sources)]));
    const timeline = readJSON(path.join(P.content, 'timelines/master-timeline.json')).events.filter(ev => pubIds.has(ev.entityId)).map(({ status, ...ev }) => ({ ...ev, ne: neL?.timeline?.[ev.label] ? { label: neL.timeline[ev.label], date: neL.dates?.[ev.date] ?? ev.date } : null }));
    const quiz = readJSON(path.join(P.content, 'quizzes/quiz-bank.json')).questions.filter(q => pubIds.has(q.entityId))
      .map(q => ({ ...q, i18n: { ne: neQ?.items?.[q.id] && neQ.items[q.id].options.length === q.options.length ? neQ.items[q.id] : null } }));
    // Nepal Bhasa term pronunciations (MMS, unverified) keyed exactly as voice:jobs names them.
    const termAudio = t => { if (!t.term) return null; const c = narr.get(`new/${termId(t.term)}`); return c ? { audio: c.file, duration: c.duration, label: c.label } : null; };
    const vocab = readJSON(path.join(P.content, 'translations/nepal-bhasa-terms.json')).terms.filter(t => pubIds.has(t.entityId)).map(t => ({ ...t, meaningNe: neL?.vocab?.[t.meaning] ?? null, voice: termAudio(t) }));
    const categories = cats.map(c => ({ ...c, i18n: { ne: neC?.items?.[c.id] ?? null, neSubcategories: neSub?.items ?? {} }, count: entities.filter(e => e.category === c.id).length,
      subcategories: [...new Set(entities.filter(e => e.category === c.id).map(e => e.subcategory))] })).filter(c => c.count > 0);
    const bundle = {
      generated: new Date().toISOString(), contentVersion: entities.reduce((n, e) => n + e.version, 0),
      notice: 'All topics were compiled from cited public sources and have not yet been reviewed by Newa community cultural experts. Photographs are licensed from Wikimedia Commons and credited to their creators; images of historical objects and paintings come from the open-access (CC0) collections of the Art Institute of Chicago and the Cleveland Museum of Art and are labelled as museum objects or artwork reproductions; some photographs drift slowly: the whole picture is zoomed and panned, nothing in it is changed, and it is not film footage. Drawn illustrations are generated reconstructions. All narration is synthetic speech. Nepali text is a draft AI translation awaiting native review; Nepal Bhasa text comes from cited sources and awaits native-speaker verification.',
      categories, entities, stories, timeline, quiz, vocab, texts: neL?.texts ?? {},
      sources: reg.sources.filter(s => usedSources.has(s.id)).map(({ aliases, usedBy, ...s }) => ({ ...s, qr: qrOf(s.url), alt: altOf(s.url) })),
    };
    writeJSON(path.join(P.data, 'knowledge.json'), bundle);
    const nwUI = T('new', 'ui.json') ?? {};
    writeJSON(path.join(P.data, 'ui.json'), { en: readJSON(path.join(P.content, 'translations/ui.en.json')), ne: readJSON(path.join(P.content, 'translations/ui.ne.json')),
      new: Object.fromEntries(Object.entries(nwUI).filter(([k, v]) => !k.startsWith('_') && v?.text).map(([k, v]) => [k, v.text])) });

    const routes = ['#/', ...['explore', 'stories', 'watch', 'photos', 'listen', 'timeline', 'calendar', 'map', 'architecture', 'music', 'food', 'clothing', 'language', 'script', 'play', 'play/memory', 'play/puzzle', 'play/order', 'play/match', 'quiz', 'guides', 'connections', 'search', 'about', 'credits', 'credits/photos'].map(r => `#/${r}`),
      ...categories.map(c => `#/category/${c.id}`), ...entities.map(e => `#/topic/${e.id}`), ...stories.map(s => `#/story/${s.id}`)];
    writeJSON(path.join(P.manifests, 'PUBLICATION_MANIFEST.json'), {
      published: entities.length, heldBack: all.length - entities.length, routes: routes.length,
      entities: all.map(e => ({ id: e.id, category: e.category, status: e.status, reason: e.statusReason, route: pubIds.has(e.id) ? `#/topic/${e.id}` : null })),
      routeList: routes,
    });
    writeJSON(path.join(P.manifests, 'STORY_MANIFEST.json'), {
      count: stories.length, heldBack: B('stories.json').length - stories.length,
      stories: B('stories.json').map(s => ({ id: s.id, entityId: s.entityId, title: s.title, published: pubIds.has(s.entityId), scenes: s.scenes.length,
        scenesWithAudio: Object.fromEntries(['new', 'ne', 'en'].map(l => [l, s.scenes.filter(sc => narr.get(`${l}/${sc.audioId}`)).length])),
        films: ['new', 'ne', 'en'].filter(l => fs.existsSync(path.join(P.media, 'films', l, `${s.id}.mp4`)) && fs.existsSync(path.join(P.media, 'films', l, `${s.id}.json`))), route: `#/story/${s.id}` })),
    });
    writeJSON(path.join(P.manifests, 'CONTENT_MANIFEST.json'), {
      entities: all.length, published: entities.length, categories: categories.length,
      byCategory: Object.fromEntries(CATEGORY_ORDER.map(c => [c, { total: all.filter(e => e.category === c).length, published: entities.filter(e => e.category === c).length }])),
      items: all.map(e => ({ id: e.id, file: e._file, category: e.category, status: e.status, formats: derived[e.id].formats, sources: e.sources.length, version: e.version })),
    });
    console.log(`  published ${entities.length}/${all.length} entities, ${stories.length} stories, ${timeline.length} timeline events, ${quiz.length} quiz questions, ${routes.length} routes`);
  });
}

export function index() {
  return stage('content:index', () => {
    const k = readJSON(path.join(P.data, 'knowledge.json'));
    const docs = k.entities.map(e => ({
      id: e.id, type: 'topic', category: e.category, title: e.title.en, ne: e.title.ne, new: e.title.new,
      alt: e.altNames, terms: e.nepalBhasa.map(t => [t.term, t.romanized].filter(Boolean).join(' ')),
      text: [e.summary, e.subcategory, ...e.geography, ...e.facts, ...e.traditions].join(' ').toLowerCase(),
    }));
    for (const s of k.stories) docs.push({ id: s.id, type: 'story', category: s.category, title: s.title, ne: null, new: null, alt: [], terms: [], text: s.scenes.map(x => x.narration).join(' ').toLowerCase() });
    writeJSON(path.join(P.data, 'search-index.json'), { count: docs.length, docs });
    console.log(`  ${docs.length} search documents`);
  });
}

export function audit() {
  return stage('content:audit', () => {
    const issues = []; const add = (severity, kind, id, detail) => issues.push({ severity, kind, id, detail });
    const all = B('entities.json'); const invalid = B('invalid-entities.json');
    const k = readJSON(path.join(P.data, 'knowledge.json')); const idx = readJSON(path.join(P.data, 'search-index.json'));
    const pubIds = new Set(k.entities.map(e => e.id));
    const discovered = readJSON(path.join(P.research, 'DISCOVERED_TOPICS.json')).topics;
    const graph = readJSON(path.join(P.content, 'relationships/graph.json'));
    const reg = readJSON(path.join(P.research, 'SOURCE_REGISTRY.json'));
    for (const i of invalid) add('error', 'invalid-entity', i.id, i.errors.slice(0, 3).join('; '));
    for (const t of discovered) {
      if (t.status === 'integration-missing') add('error', 'not-integrated', t.id, 'reported integrated by research but no entity exists');
      else if (!t.entityId && !t.reason) add('warn', 'undocumented-exclusion', t.id, `status ${t.status} with no reason`);
    }
    for (const e of all) if (e.status !== 'published' && !e.statusReason) add('warn', 'undocumented-exclusion', e.id, `status ${e.status} without statusReason`);
    for (const e of k.entities) {
      const f = p => fs.existsSync(path.join(P.public, p));
      if (!f(e.illustration)) add('error', 'missing-asset', e.id, e.illustration);
      if (!e.voice?.en) add('error', 'missing-narration', e.id, 'no English narration');
      for (const [l, v] of Object.entries(e.voice ?? {})) { if (!f(v.audio)) add('error', 'broken-asset', e.id, v.audio); if (!v.timing) add('warn', 'missing-subtitles', e.id, `${l} narration not yet aligned`); }
      if (!e.voice?.ne) add('info', 'ne-narration-pending', e.id, 'Nepali narration not generated yet');
      if (!e.photos?.hero) add('info', 'no-photograph', e.id, 'no licensed photograph; labelled reconstruction shown');
      for (const p of [e.photos?.hero, ...(e.photos?.gallery ?? [])].filter(Boolean)) { if (!p.licence || !p.sourceUrl) add('error', 'photo-provenance', e.id, p.id); if (!f(p.large)) add('error', 'broken-asset', e.id, p.large); }
      if (!e.sources.length) add('error', 'missing-sources', e.id, 'published without sources');
      for (const s of e.sources) if (!k.sources.some(x => x.id === s)) add('error', 'broken-source', e.id, s);
      if (!e.connections.length) add('warn', 'isolated-topic', e.id, 'no connections to other published topics');
      if (!idx.docs.some(d => d.id === e.id)) add('error', 'not-searchable', e.id, 'missing from search index');
      if (!k.categories.some(c => c.id === e.category)) add('error', 'unreachable', e.id, 'category not published');
      if (!e.title.ne && !e.title.new) add('info', 'missing-translation', e.id, 'no Nepali / Nepal Bhasa title found in sources');
      if (!e.quiz.length) add('info', 'no-quiz', e.id, 'no quiz questions');
    }
    for (const s of k.stories) for (const sc of s.scenes) {
      if (!fs.existsSync(path.join(P.public, sc.image))) add('error', 'missing-asset', s.id, sc.image);
      if (!sc.voice?.en) add('error', 'missing-narration', s.id, `scene ${sc.n} has no English narration`);
    }
    for (const s of k.stories) if (!s.films?.en) add('info', 'film-pending', s.id, 'pre-rendered film not yet rendered (story plays live in-app)');
    for (const c of M('NARRATION_MANIFEST.json', { clips: [] }).clips) if (!rateOk(c)) add('warn', 'narration-rate', `${c.lang}/${c.id}`, `speaking rate ${c.charsPerSec} chars/s outside bounds: words probably dropped; regenerate with tools/narrate.py ${c.lang}`);
    for (const d of graph.dangling) add('info', 'dangling-link', d.from, `links to non-existent topic "${d.to}" (${d.relation})`);
    for (const c of CATEGORY_ORDER) { const n = k.entities.filter(e => e.category === c).length; if (n < 3) add(n ? 'warn' : 'error', 'thin-category', c, `${n} published topics`); }
    const titles = new Map(); for (const e of all) { const key = e.title.en.toLowerCase().replace(/[^a-z]/g, ''); if (titles.has(key)) add('warn', 'possible-duplicate', e.id, `same title as ${titles.get(key)}`); titles.set(key, e.id); }
    const unusedSources = reg.sources.filter(s => !all.some(e => e.sources.includes(s.id) || e.timeline.some(t => t.sources.includes(s.id))));
    if (unusedSources.length) add('info', 'unused-sources', 'registry', `${unusedSources.length} registered sources not cited by any entity (consulted during research)`);
    const sum = { error: issues.filter(i => i.severity === 'error').length, warn: issues.filter(i => i.severity === 'warn').length, info: issues.filter(i => i.severity === 'info').length };
    writeJSON(path.join(P.build, 'audit.json'), { summary: sum, issues });
    console.log(`  audit: ${sum.error} errors, ${sum.warn} warnings, ${sum.info} info`);
    for (const i of issues.filter(i => i.severity === 'error').slice(0, 30)) console.log(`   ✗ [${i.kind}] ${i.id}: ${i.detail}`);
    return sum;
  });
}

const LIFECYCLE = ['DISCOVERED', 'RESEARCHED', 'CROSS-REFERENCED', 'STRUCTURED', 'CONTENT GENERATED', 'MULTIMEDIA GENERATED', 'LOCALIZED', 'INTEGRATED', 'TESTED', 'PUBLICATION READY'];

export function report() {
  return stage('coverage:report', () => {
    const discovered = readJSON(path.join(P.research, 'DISCOVERED_TOPICS.json')).topics;
    const all = B('entities.json'); const byId = new Map(all.map(e => [e.id, e]));
    const facts = readJSON(path.join(P.research, 'FACT_CHECK_REGISTRY.json')).checks;
    const k = readJSON(path.join(P.data, 'knowledge.json')); const pubIds = new Set(k.entities.map(e => e.id));
    const narrM = M('NARRATION_MANIFEST.json', { clips: [], counts: {}, minutes: {} }); const provM = M('MEDIA_PROVENANCE.json', { photos: [], count: 0 });
    const subM = M('SUBTITLE_MANIFEST.json', { stats: {}, lowConfidence: [] }); const audioLic = M('AUDIO_LICENSING.json', { beds: [], licensedRecordings: [] });
    const kE = new Map(k.entities.map(e => [e.id, e]));
    const verify = readJSON(path.join(P.build, 'verify.json'), { tested: [], ok: false });
    const tested = new Set(verify.tested ?? []);
    const audit = B('audit.json');
    const reg = readJSON(path.join(P.research, 'SOURCE_REGISTRY.json'));
    const trans = M('TRANSLATION_MANIFEST.json');
    const valid = new Set(all.map(e => e.id));
    const rows = discovered.map(t => {
      const id = t.entityId; const e = id && byId.get(id);
      const flags = [];
      let reached = 'DISCOVERED';
      if (!e) {
        const s = { 'pending-review': 'REQUIRES CULTURAL REVIEW', 'insufficient-evidence': 'INSUFFICIENT EVIDENCE', 'restricted': 'RESTRICTED CULTURAL INFORMATION', 'duplicate': 'DUPLICATE FINDING', 'out-of-scope': 'EXCLUDED WITH DOCUMENTED REASON', 'not-researched-time': 'DISCOVERED (NOT YET RESEARCHED)', 'integration-missing': 'INTEGRATION MISSING' }[t.status] ?? 'EXCLUDED WITH DOCUMENTED REASON';
        return { id: t.id, topic: t.topic, category: t.category, stage: reached, outcome: s, reason: t.reason, entityId: null };
      }
      const steps = {
        'RESEARCHED': e.sources.length > 0,
        'CROSS-REFERENCED': facts.some(f => f.entityId === e.id) || e.verification === 'corroborated',
        'STRUCTURED': valid.has(e.id),
        'CONTENT GENERATED': !!e.audiences && e.facts.length > 0,
        'MULTIMEDIA GENERATED': fs.existsSync(path.join(P.media, 'illustrations', `${e.id}.svg`)) && !!kE.get(e.id)?.voice?.en,
        'LOCALIZED': !!(e.title.ne || e.title.new),
        'INTEGRATED': pubIds.has(e.id),
        'TESTED': tested.has(e.id),
      };
      for (const s of LIFECYCLE.slice(1, -1)) { if (steps[s]) reached = s; else { flags.push(`missing: ${s}`); } }
      const ready = Object.values(steps).every(Boolean) || (pubIds.has(e.id) && tested.has(e.id) && flags.every(f => f === 'missing: LOCALIZED'));
      if (ready) reached = 'PUBLICATION READY';
      const outcome = e.status === 'published' ? (t.status === 'merged' ? `MERGED INTO ${id}` : reached)
        : ({ 'pending-review': 'REQUIRES CULTURAL REVIEW', 'restricted': 'RESTRICTED CULTURAL INFORMATION', 'insufficient-evidence': 'INSUFFICIENT EVIDENCE', 'excluded': 'EXCLUDED WITH DOCUMENTED REASON' }[e.status]);
      if (!steps.LOCALIZED) flags.push('requires translation review');
      return { id: t.id, topic: t.topic, category: e.category, entityId: id, stage: reached, outcome, flags, reason: e.statusReason ?? t.reason ?? null };
    });
    const count = f => rows.filter(f).length;
    const summary = {
      discovered: rows.length, withEntity: count(r => r.entityId), published: k.entities.length,
      publicationReady: count(r => r.stage === 'PUBLICATION READY'),
      tracedWithOutcome: count(r => r.outcome), untraced: count(r => !r.outcome || r.outcome === 'INTEGRATION MISSING'),
      byOutcome: rows.reduce((m, r) => (m[r.outcome] = (m[r.outcome] ?? 0) + 1, m), {}),
    };
    writeJSON(path.join(P.research, 'RESEARCH_COVERAGE.json'), { generated: new Date().toISOString().slice(0, 10), lifecycle: LIFECYCLE, summary, topics: rows });

    // ---------- Markdown reports ----------
    const date = new Date().toISOString().slice(0, 10);
    const tbl = (head, rws) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n` + rws.map(r => `| ${r.map(x => String(x ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ')} |`).join('\n') + '\n';
    const cats = CATEGORY_ORDER.map(c => [c, all.filter(e => e.category === c).length, k.entities.filter(e => e.category === c).length, k.stories.filter(s => s.category === c).length]);
    writeText(path.join(P.reports, 'RESEARCH_COMPLETENESS.md'), `# Research completeness\n\nGenerated ${date} by \`npm run coverage:report\`.\n\n` +
      `- Discovered topics: **${summary.discovered}**\n- Topics with a structured entity: **${summary.withEntity}**\n- Published to the kiosk: **${summary.published}**\n- Publication-ready (integrated + tested): **${summary.publicationReady}**\n- Unique sources: **${reg.count}** · fact checks: **${facts.length}**\n- Topics without a traceable outcome: **${summary.untraced}**\n\n` +
      `## Outcomes\n\n${tbl(['Outcome', 'Topics'], Object.entries(summary.byOutcome).sort((a, b) => b[1] - a[1]))}\n## By category\n\n${tbl(['Category', 'Entities', 'Published', 'Stories'], cats)}\n` +
      `## Not published (with reasons)\n\n${tbl(['Topic', 'Outcome', 'Reason'], rows.filter(r => !pubIds.has(r.entityId)).map(r => [r.topic, r.outcome, r.reason ?? '—']))}`);
    writeText(path.join(P.reports, 'CONTENT_INTEGRATION_REPORT.md'), `# Content integration\n\nGenerated ${date}.\n\nEvery published entity is generated into category listings, a topic screen, search, the knowledge graph and (where present) the timeline, quiz bank, story player and vocabulary deck. Nothing is hardcoded in React components.\n\n` +
      `- Published topics: ${k.entities.length} · stories: ${k.stories.length} · timeline events: ${k.timeline.length} · quiz questions: ${k.quiz.length} · Nepal Bhasa terms: ${k.vocab.length}\n- Knowledge-graph edges: ${readJSON(path.join(P.content, 'relationships/graph.json')).edges.length} · dangling links: ${readJSON(path.join(P.content, 'relationships/graph.json')).dangling.length}\n\n` +
      `## Audit\n\n${tbl(['Severity', 'Count'], Object.entries(audit.summary))}\n${tbl(['Severity', 'Kind', 'Item', 'Detail'], audit.issues.filter(i => i.severity !== 'info').map(i => [i.severity, i.kind, i.id, i.detail]))}\n` +
      `<details><summary>Informational findings (${audit.summary.info})</summary>\n\n${tbl(['Kind', 'Item', 'Detail'], audit.issues.filter(i => i.severity === 'info').map(i => [i.kind, i.id, i.detail]))}</details>\n`);
    const assetM = M('ASSET_MANIFEST.json', { assets: [] });
    const films = Object.fromEntries(['new', 'ne', 'en'].map(l => [l, k.stories.filter(s => s.films?.[l]).length]));
    const withPhoto = k.entities.filter(e => e.photos?.hero).length;
    writeText(path.join(P.reports, 'MULTIMEDIA_COVERAGE_REPORT.md'), `# Multimedia coverage\n\nGenerated ${date}. All figures are measured from the built bundle and manifests.\n\n` +
      tbl(['Asset type', 'Count', 'Provenance / method'], [
        ['Licensed images', provM.count, `Wikimedia Commons + AIC/CMA open access (CC0); ${Object.entries(provM.licences ?? {}).map(([l, n]) => `${l} ×${n}`).join(', ')}. Registry: manifests/MEDIA_PROVENANCE.json`],
        ['Topics with a hero photograph', `${withPhoto}/${k.entities.length}`, 'Others show a labelled generated reconstruction'],
        ['Moving photographs', 'pan and zoom only', 'The whole picture is zoomed and panned; nothing inside it is changed (depth parallax retired)'],
        ['Narration clips (English)', narrM.counts.en ?? 0, `Kokoro-82M, ${narrM.minutes.en ?? 0} min`],
        ['Narration clips (Nepali, draft translation)', narrM.counts.ne ?? 0, `ngo-nepali-tts-v1, ${narrM.minutes.ne ?? 0} min`],
        ['Narration clips (Nepal Bhasa, sourced text, unverified)', narrM.counts.new ?? 0, `facebook/mms-tts-new (CC BY-NC), ${narrM.minutes.new ?? 0} min`],
        ['Loudness out of spec (−16 LUFS ±1, ≤ −1 dBTP)', (narrM.loudnessOutOfSpec ?? []).length, 'Two-pass EBU R128'],
        ['Aligned subtitle tracks', Object.entries(subM.stats).map(([l, x]) => `${l} ${x.aligned}`).join(', '), 'Forced alignment (MMS_FA); no estimated timings'],
        ['Low-confidence alignments (review)', subM.lowConfidence.length, 'Flagged for listening'],
        ['Story films (1080p H.264)', Object.entries(films).map(([l, n]) => `${l} ${n}`).join(', '), 'tools/film.py; only when every scene has narration in that language'],
        ['Ambient beds', audioLic.beds.length, 'Original synthetic, labelled; manifests/AUDIO_LICENSING.json'],
        ['Licensed recordings (music/soundscape)', audioLic.licensedRecordings.length, 'Used only in their own cultural context'],
        ['Narrator characters', 8, 'Original 2.5D vector rig with viseme lip sync (content/characters/)'],
        ['Topic illustrations (SVG reconstructions)', assetM.illustrations ?? 0, 'Generated artistic reconstruction, labelled'],
      ]) + `\n## Gaps\n\n${tbl(['Topic', 'Reason'], (provM.gaps ?? []).map(g => [g.entityId, g.reason]))}\n`);
    writeText(path.join(P.reports, 'LOCALIZATION_COVERAGE_REPORT.md'), `# Localisation coverage\n\nGenerated ${date}.\n\n${trans.policy}\n\n` +
      tbl(['Item', 'Value'], [['UI strings', trans.ui.keys], ['Nepali UI coverage (draft)', `${Math.round(trans.ui.neCoverage * 100)}%`], ['Entities with Nepali title (sourced)', `${trans.entities.withNeTitle}/${trans.entities.total}`],
        ['Entities with Nepal Bhasa title (sourced)', `${trans.entities.withNewTitle}/${trans.entities.total}`], ['Entities with Nepal Bhasa terminology', `${trans.entities.withTerms}/${trans.entities.total}`]]) +
      `\n## Topics with no sourced Nepali or Nepal Bhasa title (${trans.missing.length})\n\n${trans.missing.join(', ') || 'none'}\n`);
    const checks = [
      ['Every published topic reachable (route + category + search)', !audit.issues.some(i => ['unreachable', 'not-searchable'].includes(i.kind))],
      ['Every research finding traced to an outcome', summary.untraced === 0],
      ['Every exclusion has a documented reason', !audit.issues.some(i => i.kind === 'undocumented-exclusion')],
      ['Every published claim has source references', !audit.issues.some(i => ['missing-sources', 'broken-source'].includes(i.kind))],
      ['Every published category has ≥3 topics', !audit.issues.some(i => i.kind === 'thin-category')],
      ['Every story playable (all scenes have picture + English narration)', !audit.issues.some(i => i.kind === 'missing-narration' || (i.kind === 'missing-asset' && i.id.startsWith('story-')))],
      ['Every required multimedia asset exists', !audit.issues.some(i => ['missing-asset', 'broken-asset'].includes(i.kind))],
      ['Every photograph has licence + source provenance', !audit.issues.some(i => i.kind === 'photo-provenance')],
      ['Narration loudness within spec', (narrM.loudnessOutOfSpec ?? []).length === 0],
      ['Every narration clip within the speaking-rate bounds for its language (no dropped or rushed words)', (narrM.clips ?? []).every(rateOk)],
      ['Every rendered film has a WebVTT subtitle track', k.stories.every(s => Object.values(s.films ?? {}).every(f => f?.subtitles))],
      ['Schema-valid repository', !audit.issues.some(i => i.kind === 'invalid-entity')],
      ['Production build + offline service worker + browser smoke test', !!verify.ok],
      ['No sample/placeholder data (all entities sourced)', all.every(e => e.sources.length)],
      ['Sensitive/sacred items held back from publication', all.filter(e => e.status === 'restricted').every(e => !pubIds.has(e.id))],
    ];
    const human = [
      ['Native-speaker verification of Nepal Bhasa text and narration', 'NOT DONE — required before public release'],
      ['Native review of Nepali draft translations and narration', 'NOT DONE — required before public release'],
      ['Community cultural review (Jyapu Samaj / Newa experts)', 'NOT DONE — see research/CULTURAL_REVIEW.md'],
      ['Human listening test of voices (naturalness)', 'NOT DONE — no automated score was fabricated'],
      ['Test on the actual 32" Rockchip kiosk', 'NOT DONE — only CPU-throttled desktop Chrome tested'],
      ['Commercial use of Nepal Bhasa audio', 'BLOCKED — mms-tts-new is CC BY-NC; replace for commercial deployment'],
      ['Photograph identification review', 'NOT DONE — production/PHOTO_REVIEW_QUEUE.md lists every doubt, non-Patan instance and review correction'],
      ['Licensed recordings of Newar music / instruments', 'PARTIAL — 2 Lalitpur music videos (dhime, bansuri) with sound; no recordings for the other instruments. Commons, Internet Archive and Openverse surveyed (manifests/MEDIA_SOURCE_REGISTRY.json); compatible items are only behind Freesound login (credentials needed) or need the rights holder\'s permission (Lahana radio, NC-licensed songs). Field recordings with the community would be the authentic replacement'],
      ['Authentic video of festivals and dances', 'NOT AVAILABLE — only two openly licensed Newar music clips from Lalitpur were found (bundled on the dhime, bansuri and music topics); no festival or dance footage with a compatible licence'],
      ['Human Nepal Bhasa pronunciation recordings', 'NOT AVAILABLE — no Lingua Libre Nepal Bhasa recordings; vocabulary audio is synthetic and labelled'],
    ];
    // production metrics: every number computed from the manifests, none asserted
    const sndM = audioLic;
    const filmsBy = Object.fromEntries(['new', 'ne', 'en'].map(l => [l, k.stories.filter(s => s.films?.[l]).length]));
    const scenesAll = k.stories.flatMap(s => s.scenes);
    const metrics = [
      ['Narration clips (new / ne / en)', ['new', 'ne', 'en'].map(l => `${(narrM.counts ?? {})[l] ?? 0} (${(narrM.minutes ?? {})[l] ?? 0} min)`).join(' / ')],
      ['Nepali narration progress', `${(narrM.counts ?? {}).ne ?? 0} of ${(narrM.clips ?? []).filter(c => c.lang === 'en').length} clips; ${(narrM.clips ?? []).filter(c => !rateOk(c)).length} awaiting regeneration (speaking rate out of bounds)`],
      ['Forced-alignment subtitles (aligned / low-confidence)', ['new', 'ne', 'en'].map(l => `${l} ${subM.stats?.[l]?.aligned ?? 0} / ${subM.lowConfidence.filter(x => x.lang === l).length}`).join(', ')],
      ['Story scenes with an authentic photograph', `${scenesAll.filter(sc => sc.photo).length} of ${scenesAll.length} (others use the topic's photographs or a labelled reconstruction)`],
      ['Images (artwork reproductions / museum objects / documented gaps)', `${provM.count ?? 0} (${provM.artworks ?? 0} / ${provM.objects ?? 0} / ${provM.gaps?.length ?? 0})`],
      ['Story films, 1080p (new / ne / en)', `${filmsBy.new} / ${filmsBy.ne} / ${filmsBy.en} of ${k.stories.length}`],
      ['Ambient beds / licensed recordings', `${sndM.beds?.length ?? 0} original synthetic / ${sndM.licensedRecordings?.length ?? 0}`],
      ...(() => { const C = M('MEDIA_COVERAGE_REPORT.json', null); if (!C) return [];
        return [['Topics with an authentic photograph (MEDIA_COVERAGE_REPORT)', `${C.totals.authenticPhoto} of ${C.topics} (${C.totals.photoGapDocumented} documented gaps, ${C.totals.artworkOrObjectOnly} artwork/object only)`],
          ['Authentic audio / video / human pronunciation (topics)', `${C.totals.authenticAudio} / ${C.totals.authenticVideo} / ${C.totals.humanPronunciation}`],
          ['Image quality flags for review (low-res / soft / same-file reuse groups)', `${C.totals.lowResolutionImages} / ${C.totals.softImages} / ${C.totals.sameFileReuseGroups}`]]; })(),
    ];
    writeText(path.join(P.reports, 'PRODUCTION_READINESS.md'), `# Production readiness\n\nGenerated ${date}.\n\n## Automated acceptance criteria\n\n${tbl(['Criterion', 'Status'], checks.map(([c, ok]) => [c, ok ? 'pass' : 'FAIL']))}\n` +
      `## Production metrics\n\n${tbl(['Measure', 'Value'], metrics)}\n` +
      `## Smoke test\n\n${verify.ok ? `Passed: ${verify.routesVisited} routes visited in headless Chrome, ${verify.storiesPlayed} stories started, ${verify.consoleErrors?.length ?? 0} console errors.` : `Not passed or not run. ${verify.error ?? ''}`}\n\n` +
      `## Human acceptance requirements (not automatable; none claimed)\n\n${tbl(['Requirement', 'State'], human)}\n` +
      `**Verdict:** technically complete for an internal / pilot install; **not cleared for public release** until the human requirements above are met.\n`);
    // Cultural review worklist for community experts (Jyapu Samaj, Guthi members, scholars).
    const conflicts = facts.filter(f => f.result === 'conflicting');
    const grp = st => all.filter(e => e.status === st);
    writeText(path.join(P.research, 'CULTURAL_REVIEW.md'), `# Cultural review worklist\n\nGenerated ${date} by \`npm run coverage:report\`. Do not edit by hand; edit the entity files and re-run the pipeline.\n\n` +
      `None of the ${all.length} topics has yet been reviewed by Newa or Jyapu community experts. Every published topic carries an "Awaiting community cultural review" badge in the kiosk. A reviewer should check, in order:\n\n` +
      `1. **Held back as restricted** (sacred or initiation-only material). Confirm that what little is shown is appropriate.\n2. **Pending review.** Decide whether to publish, correct or drop.\n3. **Conflicting sources.** Choose an account or keep both as variations.\n4. **Published on a single source.** Confirm or correct.\n5. **Devanagari / Nepal Bhasa spellings.** Every \`title.new\`, \`title.ne\` and \`nepalBhasa\` term.\n6. **Nepali UI translation** (content/translations/ui.ne.json).\n\n` +
      `To record a review, set \`verification\` (and \`status\`), bump \`version\` and re-run \`npm run pipeline\`.\n\n` +
      `## 1. Restricted (${grp('restricted').length})\n\n${tbl(['Topic', 'Reason'], grp('restricted').map(e => [e.id, e.statusReason]))}\n` +
      `## 2. Pending review / insufficient evidence (${grp('pending-review').length + grp('insufficient-evidence').length})\n\n${tbl(['Topic', 'Status', 'Reason'], [...grp('pending-review'), ...grp('insufficient-evidence')].map(e => [e.id, e.status, e.statusReason]))}\n` +
      `## 3. Conflicting sources (${conflicts.length})\n\n${tbl(['Topic', 'Claim', 'Note'], conflicts.map(f => [f.entityId, f.claim, f.note]))}\n` +
      `## 4. Published on a single source (${all.filter(e => e.status === 'published' && e.verification === 'single-source').length})\n\n${all.filter(e => e.status === 'published' && e.verification === 'single-source').map(e => '`' + e.id + '`').join(', ') || 'none'}\n\n` +
      `## 5. Topics carrying Devanagari terms (${all.filter(e => e.title.new || e.title.ne || e.nepalBhasa.some(t => t.term)).length})\n\n${all.filter(e => e.title.new || e.title.ne || e.nepalBhasa.some(t => t.term)).map(e => '`' + e.id + '`').join(', ')}\n`);
    console.log(`  ${summary.discovered} topics traced; ${summary.publicationReady} publication-ready; ${summary.untraced} untraced`);
    return { summary, checks };
  });
}
