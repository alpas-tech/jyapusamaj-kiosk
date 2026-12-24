// voice:jobs — build per-language narration job lists for tools/narrate.py.
// Languages are never substituted for one another: a clip exists in a language only when text in that
// language exists (English source; Nepali draft translation; Nepal Bhasa *sourced* text only).
import fs from 'node:fs';
import path from 'node:path';
import { P, readJSON, writeJSON, stage } from '../lib/common.mjs';

const tr = (lang, f) => { const p = path.join(P.content, 'translations', lang, f); return fs.existsSync(p) ? readJSON(p) : null; };
import crypto from 'node:crypto';
export const termId = term => `term-${crypto.createHash('sha1').update(term.replace(/[\u200c\u200d]/g, '').replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 12)}`;
const clean = s => s.replace(/[\u200c\u200d]/g, '').replace(/\s+/g, ' ').trim();

export function jobs() {
  return stage('voice:jobs', () => {
    const profiles = readJSON(path.join(P.content, 'characters/voice-profiles.json'));
    const ents = readJSON(path.join(P.build, 'entities.json')).filter(e => e.status === 'published');
    const byId = new Map(ents.map(e => [e.id, e]));
    const derived = readJSON(path.join(P.build, 'derived.json'));
    const stories = readJSON(path.join(P.build, 'stories.json'));
    const narrator = s => profiles.storyNarratorByCategory[byId.get(s.entityId)?.category] ?? 'guide';
    const v = (ch, lang) => ({ character: ch, ...profiles.characters[ch][lang] });
    const out = { en: [], ne: [], new: [] }; const missing = { ne: [], new: [] };

    // English: source text
    for (const e of ents) out.en.push({ id: derived[e.id].narration.id, kind: 'topic', entityId: e.id, text: derived[e.id].narration.text, voice: v('guide', 'en') });
    for (const s of stories) for (const sc of s.scenes) out.en.push({ id: sc.audioId, kind: 'scene', storyId: s.id, entityId: s.entityId, text: sc.spoken, voice: v(narrator(s), 'en') });

    // Nepali: draft translations (flagged draft-needs-review downstream)
    const neS = tr('ne', 'stories.json'), neE = tr('ne', 'entities.json');
    for (const e of ents) {
      const t = neE?.items?.[e.id]?.spoken;
      if (t && !/[A-Za-z0-9\u0966-\u096f]/.test(t)) out.ne.push({ id: `topic-${e.id}`, kind: 'topic', entityId: e.id, text: clean(t), voice: v('guide', 'ne') });
      else missing.ne.push(`topic-${e.id}`);
    }
    for (const s of stories) for (const sc of s.scenes) {
      const t = neS?.stories?.[s.id]?.scenes?.[sc.audioId];
      if (t?.spoken && t.sourceHash === sc.hash) out.ne.push({ id: sc.audioId, kind: 'scene', storyId: s.id, entityId: s.entityId, text: clean(t.spoken), voice: v(narrator(s), 'ne') });
      else missing.ne.push(sc.audioId + (t ? ' (stale translation)' : ''));
    }

    // Nepal Bhasa: only sourced text (new.wikipedia leads, sourced vocabulary terms). Never translated by us.
    const nwE = tr('new', 'entities.json'), pron = tr('new', 'pronunciation.json');
    for (const e of ents) {
      const it = nwE?.items?.[e.id];
      // Spoken form: drop bracketed glosses that contain Latin script or digits, and quotation marks. Numbers are
      // never converted into Nepal Bhasa words by us — a lead that still contains digits is not voiced.
      const spoken = it?.lead && clean(`${it.title.replace(/\s*\(.*?\)/g, '')}। ${it.lead}`.replace(/\s*\([^)]*[A-Za-z0-9][^)]*\)/g, '').replace(/["“”'‘’]/g, '').replace(/[\u200e\u200f]/g, ''));
      if (spoken && ['exact', 'alias'].includes(it.match) && !/[A-Za-z0-9\u0966-\u096f]/.test(spoken)) out.new.push({ id: `topic-${e.id}`, kind: 'topic', entityId: e.id, text: spoken, voice: v('guide', 'new'), source: it.article });
      else missing.new.push(`topic-${e.id}${it?.lead ? ' (lead not voiceable: digits/latin or non-exact match)' : ''}`);
    }
    const terms = Array.isArray(pron) ? pron : pron?.terms ?? pron?.items ?? [];
    for (const t of terms) if (t.term) out.new.push({ id: termId(t.term), kind: 'term', text: clean(t.ttsRespelling || t.term), display: t.term, voice: v('guide', 'new') });

    // Language packs: AI-draft translations, spoken only where the sentence exists in that language. Topic introduction = title + summary.
    const V = readJSON(path.join(P.content, 'i18n/voices.json')); const L = readJSON(path.join(P.content, 'i18n/languages.json')).languages;
    const sid = en => crypto.createHash('sha1').update(en).digest('hex').slice(0, 10); // same id as tools/i18n.py
    for (const [speech, voices] of Object.entries(V.languages)) {
      const l = L.find(x => (x.speech ?? x.code) === speech && !x.derivedFrom); const t = l && tr(`packs/${l.code}`, 'strings.json')?.strings; if (!t) continue; out[speech] = [];
      const pv = ch => ({ character: ch, engine: voices.engine, code: voices.code, voice: voices[V.roles[ch]] }); const stop = /[.!?。！？؟।]$/;
      for (const e of ents) { const a = t[sid(e.title.en)], b = t[sid(e.summary)]; if (a && b) out[speech].push({ id: derived[e.id].narration.id, kind: 'topic', entityId: e.id, text: clean(`${a}${stop.test(a) ? '' : ['hans', 'jpan'].includes(l.script) ? '。' : l.script === 'deva' ? '।' : l.script === 'thai' ? '' : '.'} ${b}`), voice: pv('guide') }); }
      for (const s of stories) for (const sc of s.scenes) { const x = t[sid(sc.narration)]; if (x) out[speech].push({ id: sc.audioId, kind: 'scene', storyId: s.id, entityId: s.entityId, text: clean(x), voice: pv(narrator(s)) }); }
      console.log(`  ${speech}: ${out[speech].length} clips to speak`);
    }

    for (const lang of Object.keys(out)) writeJSON(path.join(P.build, `narration-jobs-${lang}.json`), out[lang]);
    writeJSON(path.join(P.build, 'narration-missing.json'), missing);
    console.log(`  jobs: en ${out.en.length}, ne ${out.ne.length} (missing ${missing.ne.length}), new ${out.new.length} (topics without sourced text ${missing.new.length})`);
  });
}
