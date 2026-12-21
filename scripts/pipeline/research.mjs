// research:discover | research:ingest | research:validate
// Web research itself is performed by Claude research agents following research/ORCHESTRATION.md
// (ordinary scripts cannot browse and judge sources). These stages merge, normalise and check what they produced.
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import { P, readJSON, writeJSON, loadEntities, loadStaging, stage, rel } from '../lib/common.mjs';

const INTEGRATED = new Set(['integrated', 'merged']);

export function discover() {
  return stage('research:discover', () => {
    const entities = loadEntities();
    const byId = new Map(entities.map(e => [e.id, e]));
    const staged = loadStaging('discovered');
    const topics = new Map();
    for (const d of staged) {
      const id = d.proposedId || d.topic?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id) continue;
      const prev = topics.get(id);
      const rec = {
        id, topic: d.topic, category: d.category ?? null, domain: d._domain,
        reportedStatus: d.status, mergedInto: d.mergedInto ?? null, reason: d.reason ?? null, sources: d.sources ?? [], round: d.round ?? 1,
      };
      if (!rec.reason && rec.reportedStatus === 'not-researched-time') rec.reason = 'Discovered during research but not yet researched; queued for a follow-up research round (see research/ORCHESTRATION.md).';
      // If two agents report the same topic, keep the one that integrated it.
      // Later research rounds supersede earlier ones; within a round, an integrating report wins.
      if (!prev || rec.round > prev.round || (rec.round === prev.round && !INTEGRATED.has(prev.reportedStatus) && INTEGRATED.has(rec.reportedStatus))) topics.set(id, prev ? { ...rec, alsoReportedBy: [prev.domain] } : rec);
      else prev.alsoReportedBy = [...(prev.alsoReportedBy || []), rec.domain];
    }
    // Every entity is a discovered topic even if an agent forgot to log it.
    for (const e of entities) if (!topics.has(e.id)) topics.set(e.id, {
      id: e.id, topic: e.title.en, category: e.category, domain: 'entity-file', reportedStatus: 'integrated', mergedInto: null, reason: null, sources: e.sources,
    });
    // Reconcile: claimed-integrated topics must have an entity (directly or via mergedInto).
    const list = [...topics.values()].map(t => {
      const target = t.mergedInto && byId.has(t.mergedInto) ? t.mergedInto : byId.has(t.id) ? t.id : null;
      let status = t.reportedStatus;
      if (byId.has(t.id)) status = 'integrated';
      else if (t.mergedInto && byId.has(t.mergedInto)) status = 'merged';
      else if (INTEGRATED.has(status)) status = 'integration-missing';
      return { ...t, status, entityId: target };
    }).sort((a, b) => a.id.localeCompare(b.id));
    writeJSON(path.join(P.research, 'DISCOVERED_TOPICS.json'), { generated: new Date().toISOString().slice(0, 10), count: list.length, topics: list });
    console.log(`  ${list.length} discovered topics (${list.filter(t => t.entityId).length} with entities)`);
    return list;
  });
}

export function ingest() {
  return stage('research:ingest', () => {
    // Sources: dedupe by URL across domains; keep every domain id as alias of the canonical record.
    const raw = loadStaging('sources');
    const byUrl = new Map(); const registry = []; const alias = {};
    for (const s of raw) {
      const key = (s.url || s.id).replace(/[#?].*$/, '').replace(/\/$/, '').toLowerCase();
      const canon = byUrl.get(key);
      if (canon) { alias[s.id] = canon.id; canon.usedBy = [...new Set([...canon.usedBy, s._domain])]; continue; }
      const rec = { id: s.id, title: s.title, publisher: s.publisher ?? null, url: s.url ?? null, accessed: s.accessed ?? null, type: s.type ?? 'other', reliability: s.reliability ?? 'medium', notes: s.notes ?? null, usedBy: [s._domain], aliases: [] };
      byUrl.set(key, rec); registry.push(rec); alias[s.id] = s.id;
    }
    for (const [a, c] of Object.entries(alias)) if (a !== c) registry.find(r => r.id === c).aliases.push(a);
    writeJSON(path.join(P.research, 'SOURCE_REGISTRY.json'), { count: registry.length, sources: registry.sort((a, b) => a.id.localeCompare(b.id)), alias });

    const entities = loadEntities();
    const facts = loadStaging('factchecks').map(({ _domain, ...f }) => ({ ...f, domain: _domain }));
    writeJSON(path.join(P.research, 'FACT_CHECK_REGISTRY.json'), {
      count: facts.length,
      summary: Object.fromEntries(['corroborated', 'single-source', 'conflicting'].map(k => [k, facts.filter(f => f.result === k).length])),
      checks: facts,
    });
    const variations = loadStaging('variations').map(({ _domain, ...v }) => ({ ...v, domain: _domain }));
    // also lift regionalVariations straight from entities so nothing is lost
    for (const e of entities) if (e.regionalVariations?.length && !variations.some(v => v.entityId === e.id))
      variations.push({ entityId: e.id, topic: e.title.en, variants: e.regionalVariations.map(r => ({ place: r.place, practice: r.note, sources: e.sources })), domain: 'entity-file' });
    writeJSON(path.join(P.research, 'CULTURAL_VARIATIONS.json'), { count: variations.length, variations });

    const findings = entities.map(e => ({
      findingId: `finding-${e.id}`, entityId: e.id, category: e.category, title: e.title.en,
      sources: e.sources.map(s => alias[s] ?? s), confidence: e.confidence, verification: e.verification,
      status: e.status, statusReason: e.statusReason, factChecks: facts.filter(f => f.entityId === e.id).length,
      file: e._file,
    }));
    writeJSON(path.join(P.research, 'RESEARCH_FINDINGS.json'), { count: findings.length, findings });

    const discovered = readJSON(path.join(P.research, 'DISCOVERED_TOPICS.json'), { topics: [] }).topics;
    const excluded = [
      ...discovered.filter(t => !t.entityId).map(t => ({ id: t.id, topic: t.topic, status: t.status, reason: t.reason || 'No reason recorded by research agent', source: 'discovery-log' })),
      ...entities.filter(e => e.status !== 'published').map(e => ({ id: e.id, topic: e.title.en, status: e.status, reason: e.statusReason || 'No reason recorded', source: 'entity' })),
    ];
    writeJSON(path.join(P.research, 'EXCLUDED_FINDINGS.json'), { count: excluded.length, excluded });
    console.log(`  ${registry.length} unique sources (${raw.length} raw), ${facts.length} fact checks, ${variations.length} variation records, ${excluded.length} excluded/pending`);
  });
}

export function validate({ strict = false } = {}) {
  return stage('research:validate', () => {
    const schema = readJSON(path.join(P.content, 'schema/entity.schema.json'));
    const ajv = new Ajv({ allErrors: true }); const v = ajv.compile(schema);
    const reg = readJSON(path.join(P.research, 'SOURCE_REGISTRY.json'), { alias: {} });
    const errors = []; const ids = new Map();
    for (const e of loadEntities()) {
      const { _file, ...data } = e;
      if (!v(data)) errors.push(...v.errors.map(x => `${_file}: ${x.instancePath} ${x.message}`));
      if (ids.has(e.id)) errors.push(`${_file}: duplicate id also in ${ids.get(e.id)}`); ids.set(e.id, _file);
      if (path.basename(_file, '.json') !== e.id) errors.push(`${_file}: filename ≠ id`);
      for (const s of [...(e.sources || []), ...(e.timeline || []).flatMap(t => t.sources)]) if (!reg.alias[s]) errors.push(`${_file}: unknown source ${s}`);
      for (const q of e.quiz || []) if (q.answer >= q.options.length) errors.push(`${_file}: quiz answer out of range`);
      if (e.status === 'published' && e.confidence === 'low') errors.push(`${_file}: published with low confidence`);
    }
    fs.mkdirSync(P.build, { recursive: true });
    writeJSON(path.join(P.build, 'validation.json'), { ok: errors.length === 0, errors });
    errors.slice(0, 60).forEach(x => console.log('  ✗ ' + x));
    console.log(`  ${ids.size} entities, ${errors.length} validation errors`);
    if (errors.length && strict) throw new Error('validation failed');
    return errors;
  });
}
