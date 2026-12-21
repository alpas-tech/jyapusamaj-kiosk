// knowledge:build | knowledge:relationships
import path from 'node:path';
import Ajv from 'ajv';
import { P, CATEGORY_ORDER, readJSON, writeJSON, loadEntities, stage } from '../lib/common.mjs';

// Category labels are navigation metadata written by the project (not cultural claims).
// Nepali labels are drafts awaiting translation review (see TRANSLATION_MANIFEST).
const CATEGORY_SEED = {
  'history': ['History', 'इतिहास', 'Kingdoms, eras and events that shaped Lalitpur and the Newa world.', 'timeline'],
  'jyapu-community': ['Jyapu Community', 'ज्यापु समुदाय', 'The farming community at the heart of Lalitpur’s cultural life.', 'rice-field'],
  'community-institutions': ['Community Institutions', 'सामुदायिक संस्था', 'Guthis, samajs and the organisations that keep traditions alive.', 'community-gathering'],
  'festivals': ['Festivals & Jatras', 'चाडपर्व र जात्रा', 'Chariot processions, seasonal festivals and city celebrations.', 'chariot'],
  'food': ['Food & Feasts', 'खाना र भोज', 'Dishes, drinks and feasts with meaning in Newa life.', 'food-plate'],
  'clothing': ['Clothing & Ornaments', 'पहिरन र गहना', 'Traditional dress, textiles and jewellery.', 'garment-female'],
  'architecture': ['Architecture', 'वास्तुकला', 'Pagodas, courtyards, carved windows and water spouts.', 'pagoda-temple'],
  'heritage-sites': ['Heritage Sites', 'सम्पदा स्थल', 'Squares, temples, monasteries and settlements to visit.', 'palace'],
  'arts': ['Arts', 'कला', 'Painting and visual arts of the Newa tradition.', 'painting'],
  'craftsmanship': ['Craftsmanship', 'शिल्पकला', 'Metal casting, carving, pottery and other crafts.', 'metal-craft'],
  'music': ['Music', 'सङ्गीत', 'Musical traditions, guilds and devotional singing.', 'musicians'],
  'instruments': ['Instruments', 'बाजा', 'Drums, cymbals and wind instruments.', 'drum'],
  'dances': ['Dances', 'नृत्य', 'Masked dances and sacred dance traditions.', 'masked-dance'],
  'rituals': ['Rituals & Life Cycle', 'संस्कार', 'Ceremonies that mark a life from first rice to old age.', 'ritual-offering'],
  'spirituality': ['Spirituality', 'आध्यात्मिकता', 'Deities, faiths and sacred practice.', 'deity-shrine'],
  'language': ['Language', 'भाषा', 'Nepal Bhasa, its history and everyday words.', 'storyteller'],
  'scripts': ['Scripts', 'लिपि', 'Ranjana, Prachalit and other scripts.', 'script'],
  'agriculture': ['Agriculture', 'कृषि', 'Jyapu farming, the rice cycle and its customs.', 'harvest'],
  'folklore': ['Folklore & Legends', 'लोककथा', 'Legends told in the streets and courtyards.', 'storyteller'],
  'cultural-preservation': ['Cultural Preservation', 'सांस्कृतिक संरक्षण', 'Efforts to protect and revive Newa heritage.', 'wood-craft'],
};

export function build() {
  return stage('knowledge:build', () => {
    const schema = readJSON(path.join(P.content, 'schema/entity.schema.json'));
    const v = new Ajv({ allErrors: true }).compile(schema);
    const reg = readJSON(path.join(P.research, 'SOURCE_REGISTRY.json'));
    const all = loadEntities();
    const valid = [], invalid = [];
    for (const e of all) {
      const { _file, ...data } = e;
      if (!v(data)) { invalid.push({ id: e.id, file: _file, errors: v.errors.map(x => `${x.instancePath} ${x.message}`) }); continue; }
      const norm = s => reg.alias[s] ?? s;
      valid.push({ ...data, _file, sources: [...new Set(data.sources.map(norm))], timeline: data.timeline.map(t => ({ ...t, sources: t.sources.map(norm) })) });
    }
    // Category metadata: seed missing files, keep edited ones.
    const categories = CATEGORY_ORDER.map((id, order) => {
      const f = path.join(P.content, 'categories', `${id}.json`);
      const [en, ne, blurb, icon] = CATEGORY_SEED[id];
      const existing = readJSON(f, null);
      const cat = existing ?? { id, order, title: { en, ne, new: null }, blurb, icon, translationStatus: { ne: 'draft-needs-review', new: 'not-started' } };
      writeJSON(f, cat);
      return cat;
    });
    writeJSON(path.join(P.build, 'entities.json'), valid);
    writeJSON(path.join(P.build, 'invalid-entities.json'), invalid);
    writeJSON(path.join(P.build, 'categories.json'), categories);
    console.log(`  ${valid.length} valid entities, ${invalid.length} invalid (held back), ${categories.length} categories`);
  });
}

export function relationships() {
  return stage('knowledge:relationships', () => {
    const entities = readJSON(path.join(P.build, 'entities.json'));
    const byId = new Map(entities.map(e => [e.id, e]));
    const edges = []; const dangling = []; const redirected = [];
    // Links to topics that research merged into another entity are redirected automatically.
    const merged = new Map(readJSON(path.join(P.research, 'DISCOVERED_TOPICS.json'), { topics: [] }).topics
      .filter(t => t.mergedInto && byId.has(t.mergedInto)).map(t => [t.id, t.mergedInto]));
    for (const e of entities) for (const r of e.related) {
      let to = r.id;
      if (!byId.has(to) && merged.has(to)) { redirected.push({ from: e.id, original: to, to: merged.get(to) }); to = merged.get(to); }
      if (to === e.id || edges.some(x => x.from === e.id && x.to === to)) continue;
      if (!byId.has(to)) { dangling.push({ from: e.id, to, relation: r.relation }); continue; }
      edges.push({ from: e.id, to, relation: r.relation, kind: to === r.id ? 'explicit' : 'explicit-redirected' });
    }
    // Neighbourhoods, both directions
    const nb = new Map(entities.map(e => [e.id, new Map()]));
    for (const ed of edges) {
      nb.get(ed.from).set(ed.to, ed.relation);
      if (!nb.get(ed.to).has(ed.from)) nb.get(ed.to).set(ed.from, `linked from: ${ed.relation}`);
    }
    // Local recommendation scoring (no backend / AI): links, shared neighbours, shared places, shared sources, category.
    const words = e => new Set(e.geography.map(g => g.toLowerCase()));
    const recs = {};
    for (const e of entities) {
      const scores = new Map();
      const add = (id, s, why) => { if (id === e.id) return; const c = scores.get(id) ?? { score: 0, why: new Set() }; c.score += s; c.why.add(why); scores.set(id, c); };
      for (const [id] of nb.get(e.id)) add(id, 5, 'directly connected');
      for (const [id] of nb.get(e.id)) for (const [id2] of nb.get(id)) add(id2, 1, `connected through ${byId.get(id).title.en}`);
      const g = words(e);
      for (const o of entities) {
        if (o.id === e.id) continue;
        if ([...words(o)].some(w => g.has(w))) add(o.id, 0.5, 'same place');
        if (o.sources.some(s => e.sources.includes(s))) add(o.id, 0.3, 'shared research source');
        if (o.category === e.category) add(o.id, 0.6, 'same theme');
      }
      recs[e.id] = [...scores.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 8)
        .map(([id, c]) => ({ id, score: +c.score.toFixed(2), why: [...c.why][0] }));
    }
    const graph = {
      nodes: entities.map(e => ({ id: e.id, title: e.title.en, category: e.category, status: e.status, degree: nb.get(e.id).size })),
      edges, dangling, redirected,
      neighbours: Object.fromEntries([...nb].map(([id, m]) => [id, [...m].map(([to, relation]) => ({ id: to, relation }))])),
      recommendations: recs,
      isolated: entities.filter(e => nb.get(e.id).size === 0).map(e => e.id),
    };
    writeJSON(path.join(P.manifests, 'KNOWLEDGE_GRAPH.json'), { nodes: graph.nodes.length, edges: edges.length, dangling: dangling.length, isolated: graph.isolated, graph: { nodes: graph.nodes, edges, dangling } });
    writeJSON(path.join(P.content, 'relationships/graph.json'), graph);
    console.log(`  ${edges.length} edges, ${redirected.length} links redirected to merged topics, ${dangling.length} dangling links, ${graph.isolated.length} isolated topics`);
  });
}
