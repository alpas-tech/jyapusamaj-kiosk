// content:generate | quizzes:generate | stories:generate | content:localize
// Transforms researched entities into the derived educational formats the kiosk uses.
// Nothing here adds new facts: every derived text is assembled from researched entity fields.
import path from 'node:path';
import fs from 'node:fs';
import { P, readJSON, writeJSON, stage, sentences, hash } from '../lib/common.mjs';

const ents = () => readJSON(path.join(P.build, 'entities.json'));
const clip = (text, max) => { let out = ''; for (const s of sentences(text)) { if ((out + ' ' + s).length > max && out) break; out = (out ? out + ' ' : '') + s; } return out; };
// Make narration friendlier to English TTS: drop bracketed asides and Devanagari (read aloud badly).
export const speakable = t => (t || '').replace(/\([^)]*\)/g, '').replace(/[\u0900-\u097F]+/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();

export function generate() {
  return stage('content:generate', () => {
    const list = ents();
    const graph = readJSON(path.join(P.content, 'relationships/graph.json'));
    const derived = {};
    for (const e of list) {
      const narration = speakable(`${e.title.en}. ${clip(e.summary, 400)} ${clip(e.culturalSignificance || e.history || '', 380)}`);
      derived[e.id] = {
        quick: e.summary,
        narration: { id: `topic-${e.id}`, text: narration, hash: hash(narration) },
        hotspots: e.visual.features, // positions added by assets:generate
        // Compare: regional variations are a researched comparison; render as a table in-app.
        comparison: e.regionalVariations.length >= 2 ? e.regionalVariations : null,
        recommendations: graph.recommendations[e.id] ?? [],
        formats: [
          'quick-summary', 'detailed', e.audiences.child && 'child', e.audiences.tourist && 'tourist', e.audiences.advanced && 'advanced',
          e.process?.length && 'process-animation', e.story && 'story', e.quiz.length && 'quiz', e.nepalBhasa.length && 'vocabulary',
          e.timeline.length && 'timeline', e.regionalVariations.length >= 2 && 'comparison', e.visual.features.length && 'hotspots',
        ].filter(Boolean),
      };
    }
    writeJSON(path.join(P.build, 'derived.json'), derived);

    // Master timeline aggregated from sourced timeline entries across all entities.
    const events = list.flatMap(e => e.timeline.map(t => ({ ...t, entityId: e.id, entityTitle: e.title.en, category: e.category, status: e.status })))
      .sort((a, b) => a.sortYear - b.sortYear);
    const seen = new Set();
    const deduped = events.filter(ev => { const k = `${ev.sortYear}|${ev.label.toLowerCase().slice(0, 40)}`; if (seen.has(k)) return false; seen.add(k); return true; });
    writeJSON(path.join(P.content, 'timelines/master-timeline.json'), { count: deduped.length, events: deduped });

    // Vocabulary: every sourced Nepal Bhasa term across the repository.
    const vocab = list.flatMap(e => e.nepalBhasa.map(t => ({ ...t, entityId: e.id, entityTitle: e.title.en, category: e.category })));
    const vseen = new Set();
    writeJSON(path.join(P.content, 'translations/nepal-bhasa-terms.json'), { count: vocab.length, terms: vocab.filter(v => { const k = v.romanized.toLowerCase(); if (vseen.has(k)) return false; vseen.add(k); return true; }) });
    console.log(`  derived content for ${list.length} entities; ${deduped.length} timeline events; ${vseen.size} Nepal Bhasa terms`);
  });
}

export function quizzes() {
  return stage('quizzes:generate', () => {
    const bank = ents().filter(e => e.status === 'published').flatMap(e => e.quiz.map((q, i) => ({ id: `${e.id}-q${i + 1}`, entityId: e.id, category: e.category, ...q })));
    writeJSON(path.join(P.content, 'quizzes/quiz-bank.json'), { count: bank.length, questions: bank });
    console.log(`  ${bank.length} quiz questions`);
  });
}

export function stories() {
  return stage('stories:generate', () => {
    const list = ents().filter(e => e.story);
    const stories = list.map(e => ({
      id: `story-${e.id}`, entityId: e.id, title: e.story.title, category: e.category, status: e.status, palette: e.visual.palette,
      scenes: e.story.scenes.map((s, i) => {
        const narration = speakable(s.narration);
        return { n: i + 1, heading: s.heading, narration: s.narration, spoken: narration, visual: s.visual, audioId: `story-${e.id}-${i + 1}`, hash: hash(narration) };
      }),
    }));
    for (const s of stories) writeJSON(path.join(P.content, 'stories', `${s.id}.json`), s);
    // remove stories whose entity no longer has one
    for (const f of fs.readdirSync(path.join(P.content, 'stories'))) if (!stories.some(s => `${s.id}.json` === f)) fs.rmSync(path.join(P.content, 'stories', f));
    writeJSON(path.join(P.build, 'stories.json'), stories);
    console.log(`  ${stories.length} stories, ${stories.reduce((n, s) => n + s.scenes.length, 0)} scenes`);
  });
}

export function localize() {
  return stage('content:localize', () => {
    const list = ents();
    const ui = { en: readJSON(path.join(P.content, 'translations/ui.en.json')), ne: readJSON(path.join(P.content, 'translations/ui.ne.json')) };
    const keys = Object.keys(ui.en);
    const uiCoverage = { ne: keys.filter(k => ui.ne[k]).length / keys.length };
    const cats = readJSON(path.join(P.build, 'categories.json'));
    const per = list.map(e => ({ id: e.id, titleNe: !!e.title.ne, titleNew: !!e.title.new, terms: e.nepalBhasa.length, status: e.translationStatus }));
    const manifest = {
      policy: 'English is the reviewed source language. Nepali UI strings and category labels are drafts pending native review. Entity titles in Nepali / Nepal Bhasa appear only where found in sources. Body text is not machine-translated: no translation is published without fluent-speaker review.',
      languages: { en: 'complete', ne: 'ui-draft + sourced titles', new: 'sourced titles and terminology only' },
      ui: { keys: keys.length, neCoverage: +uiCoverage.ne.toFixed(3), neStatus: 'draft-needs-review' },
      categories: cats.map(c => ({ id: c.id, ne: c.title.ne, status: c.translationStatus })),
      entities: { total: list.length, withNeTitle: per.filter(p => p.titleNe).length, withNewTitle: per.filter(p => p.titleNew).length, withTerms: per.filter(p => p.terms).length },
      missing: per.filter(p => !p.titleNe && !p.titleNew).map(p => p.id),
      perEntity: per,
    };
    writeJSON(path.join(P.manifests, 'TRANSLATION_MANIFEST.json'), manifest);
    console.log(`  UI ne coverage ${(uiCoverage.ne * 100).toFixed(0)}%; ${manifest.entities.withNeTitle} NE titles, ${manifest.entities.withNewTitle} Nepal Bhasa titles`);
  });
}
