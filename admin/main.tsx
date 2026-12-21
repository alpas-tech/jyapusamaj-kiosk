// Development-time inspection console for maintainers. Reads pipeline outputs; never writes.
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

const FILES = {
  coverage: 'research/RESEARCH_COVERAGE.json', sources: 'research/SOURCE_REGISTRY.json', facts: 'research/FACT_CHECK_REGISTRY.json',
  excluded: 'research/EXCLUDED_FINDINGS.json', content: 'manifests/CONTENT_MANIFEST.json', assets: 'manifests/ASSET_MANIFEST.json',
  narration: 'manifests/NARRATION_MANIFEST.json', subtitles: 'manifests/SUBTITLE_MANIFEST.json', photos: 'manifests/MEDIA_PROVENANCE.json', sound: 'manifests/AUDIO_LICENSING.json', stories: 'manifests/STORY_MANIFEST.json',
  translation: 'manifests/TRANSLATION_MANIFEST.json', graph: 'manifests/KNOWLEDGE_GRAPH.json', publication: 'manifests/PUBLICATION_MANIFEST.json',
  audit: 'build/audit.json', verify: 'build/verify.json', entities: 'build/entities.json',
} as const;
type Data = Record<keyof typeof FILES, any>;
const TABS = ['Overview', 'Topics', 'Sources', 'Multimedia', 'Translation', 'Relationships', 'Audit', 'Readiness'] as const;

function App() {
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<typeof TABS[number]>('Overview');
  const [q, setQ] = useState('');
  useEffect(() => {
    Promise.all(Object.entries(FILES).map(([k, f]) => fetch(`/repo/${f}`).then(r => r.ok ? r.json() : null).catch(() => null).then(v => [k, v])))
      .then(e => setD(Object.fromEntries(e)));
  }, []);
  if (!d) return <p style={S.page}>Loading pipeline outputs…</p>;
  const missing = Object.entries(d).filter(([, v]) => !v).map(([k]) => FILES[k as keyof Data]);
  return (
    <div style={S.page}>
      <h1 style={{ margin: 0 }}>Newa Heritage Kiosk: content administration <small style={S.muted}>development only</small></h1>
      {missing.length > 0 && <p style={S.warn}>Missing outputs (run <code>npm run pipeline</code>): {missing.join(', ')}</p>}
      <nav style={{ display: 'flex', gap: 6, margin: '16px 0' }}>{TABS.map(t => <button key={t} onClick={() => setTab(t)} style={{ ...S.tab, ...(tab === t ? S.tabOn : {}) }}>{t}</button>)}</nav>
      {tab === 'Overview' && <Overview d={d} />}
      {tab === 'Topics' && <Topics d={d} q={q} setQ={setQ} />}
      {tab === 'Sources' && <Table rows={d.sources?.sources ?? []} cols={['id', 'title', 'publisher', 'type', 'reliability', 'usedBy', 'url']} q={q} setQ={setQ} />}
      {tab === 'Multimedia' && <Multimedia d={d} />}
      {tab === 'Translation' && <><Kv o={{ ...d.translation?.ui, ...d.translation?.entities }} /><p>{d.translation?.policy}</p><Table rows={d.translation?.perEntity ?? []} cols={['id', 'titleNe', 'titleNew', 'terms', 'status']} q={q} setQ={setQ} /></>}
      {tab === 'Relationships' && <><Kv o={{ nodes: d.graph?.nodes, edges: d.graph?.edges, dangling: d.graph?.dangling, isolated: d.graph?.isolated?.length }} />
        <h3>Dangling links</h3><Table rows={d.graph?.graph?.dangling ?? []} cols={['from', 'to', 'relation']} q={q} setQ={setQ} /></>}
      {tab === 'Audit' && <><Kv o={d.audit?.summary ?? {}} /><Table rows={d.audit?.issues ?? []} cols={['severity', 'kind', 'id', 'detail']} q={q} setQ={setQ} /></>}
      {tab === 'Readiness' && <Readiness d={d} />}
    </div>
  );
}

function Overview({ d }: { d: Data }) {
  const s = d.coverage?.summary ?? {};
  const tiles: [string, any][] = [
    ['Discovered topics', s.discovered], ['Structured entities', d.entities?.length], ['Published', d.publication?.published], ['Held back', d.publication?.heldBack],
    ['Publication-ready', s.publicationReady], ['Unique sources', d.sources?.count], ['Fact checks', d.facts?.count], ['Stories', d.stories?.count],
    ['Narration clips', d.narration?.clips?.length], ['Photographs', d.photos?.count], ['Graph edges', d.graph?.edges], ['Audit errors', d.audit?.summary?.error],
  ];
  return <>
    <div style={S.grid}>{tiles.map(([k, v]) => <div key={k} style={S.tile}><div style={S.big}>{v ?? '—'}</div><div style={S.muted}>{k}</div></div>)}</div>
    <h3>Outcomes</h3><Kv o={s.byOutcome ?? {}} />
    <h3>By category</h3><Kv o={Object.fromEntries(Object.entries(d.content?.byCategory ?? {}).map(([k, v]: any) => [k, `${v.published} / ${v.total}`]))} />
  </>;
}

function Topics({ d, q, setQ }: { d: Data; q: string; setQ: (s: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const rows = d.coverage?.topics ?? [];
  const e = d.entities?.find((x: any) => x.id === sel);
  return <div style={{ display: 'grid', gridTemplateColumns: sel ? '1fr 1fr' : '1fr', gap: 16 }}>
    <Table rows={rows} cols={['id', 'category', 'stage', 'outcome', 'flags', 'reason']} q={q} setQ={setQ} onRow={r => setSel(r.entityId)} />
    {e && <div style={S.panel}><button onClick={() => setSel(null)}>close</button>
      <h2>{e.title.en} <small style={S.muted}>{e.title.new ?? ''} {e.title.ne ?? ''}</small></h2>
      <img src={`/repo/public/media/illustrations/${e.id}.svg`} style={{ width: '100%', borderRadius: 8 }} />
      <Kv o={{ status: e.status, reason: e.statusReason, confidence: e.confidence, verification: e.verification, sources: e.sources.join(', '), file: e._file, version: e.version, story: !!e.story, quiz: e.quiz.length, related: e.related.length }} />
      <p>{e.summary}</p></div>}
  </div>;
}

function Multimedia({ d }: { d: Data }) {
  const n = d.narration, st = d.stories?.stories ?? [];
  return <>
    <Kv o={{ illustrations: d.assets?.illustrations, sceneIllustrations: d.assets?.sceneIllustrations, photographs: d.photos?.count, entitiesWithPhotos: d.photos?.entitiesWithPhotos, photoGaps: d.photos?.gaps?.length,
      ...Object.fromEntries(Object.entries(n?.counts ?? {}).map(([l, c]) => [`narration.${l}`, `${c} clips, ${n.minutes?.[l]} min`])), loudnessOutOfSpec: n?.loudnessOutOfSpec?.length,
      lowConfidenceAlignments: d.subtitles?.lowConfidence?.length, beds: d.sound?.beds?.length, licensedRecordings: d.sound?.licensedRecordings?.length }} />
    <h3>Stories</h3><Table rows={st.map((s: any) => ({ ...s, scenesWithAudio: Object.entries(s.scenesWithAudio ?? {}).map(([l, c]) => `${l}:${c}`).join(' '), films: (s.films ?? []).join(' ') }))} cols={['id', 'published', 'scenes', 'scenesWithAudio', 'films']} q="" setQ={() => {}} />
    <h3>Photographs</h3><Table rows={d.photos?.photos ?? []} cols={['id', 'entityId', 'role', 'licence', 'creator', 'sourceUrl']} q="" setQ={() => {}} />
  </>;
}

function Readiness({ d }: { d: Data }) {
  const [md, setMd] = useState('');
  useEffect(() => { fetch('/repo/reports/PRODUCTION_READINESS.md').then(r => r.text()).then(setMd); }, []);
  return <><Kv o={{ smokeTestPassed: d.verify?.ok, routesVisited: d.verify?.routesVisited, topicsTested: d.verify?.tested?.length, storiesPlayed: d.verify?.storiesPlayed, consoleErrors: d.verify?.consoleErrors?.length }} />
    <pre style={S.pre}>{md}</pre></>;
}

function Table({ rows, cols, q, setQ, onRow }: { rows: any[]; cols: string[]; q: string; setQ: (s: string) => void; onRow?: (r: any) => void }) {
  const filtered = useMemo(() => rows.filter(r => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const fmt = (v: any) => v == null ? '' : typeof v === 'object' ? (Array.isArray(v) ? v.join(', ') : JSON.stringify(v)) : String(v);
  return <div>
    <input placeholder="filter…" value={q} onChange={e => setQ(e.target.value)} style={S.input} /> <span style={S.muted}>{filtered.length} rows</span>
    <div style={{ overflow: 'auto', maxHeight: '70vh' }}><table style={S.table}><thead><tr>{cols.map(c => <th key={c} style={S.th}>{c}</th>)}</tr></thead>
      <tbody>{filtered.map((r, i) => <tr key={i} onClick={() => onRow?.(r)} style={{ cursor: onRow ? 'pointer' : undefined, background: i % 2 ? '#f7f3ec' : '#fff' }}>
        {cols.map(c => <td key={c} style={S.td}>{fmt(r[c])}</td>)}</tr>)}</tbody></table></div>
  </div>;
}
const Kv = ({ o }: { o: Record<string, any> }) => <table style={S.table}><tbody>{Object.entries(o).map(([k, v]) => <tr key={k}><th style={{ ...S.th, textAlign: 'left' }}>{k}</th><td style={S.td}>{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}</td></tr>)}</tbody></table>;

const S: Record<string, React.CSSProperties> = {
  page: { fontFamily: 'system-ui, sans-serif', padding: 24, color: '#222', background: '#fbf8f2', minHeight: '100vh' },
  muted: { color: '#7a6a5a', fontSize: 13, fontWeight: 400 }, warn: { background: '#fde2d6', padding: 10, borderRadius: 6 },
  tab: { padding: '8px 14px', border: '1px solid #d9c7a6', background: '#fff', borderRadius: 6, cursor: 'pointer' }, tabOn: { background: '#1b120c', color: '#fff' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 }, tile: { background: '#fff', padding: 14, borderRadius: 8, border: '1px solid #eadfcb' },
  big: { fontSize: 28, fontWeight: 700, color: '#9c3b26' }, table: { borderCollapse: 'collapse', width: '100%', fontSize: 13, background: '#fff' },
  th: { position: 'sticky', top: 0, background: '#efe6d6', padding: '6px 8px', borderBottom: '1px solid #d9c7a6', textAlign: 'left' },
  td: { padding: '5px 8px', borderBottom: '1px solid #eee', verticalAlign: 'top', maxWidth: 420, overflowWrap: 'anywhere' },
  input: { padding: 6, margin: '8px 0', width: 300 }, panel: { background: '#fff', padding: 16, borderRadius: 8, position: 'sticky', top: 0, alignSelf: 'start' },
  pre: { whiteSpace: 'pre-wrap', background: '#fff', padding: 16 },
};

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
