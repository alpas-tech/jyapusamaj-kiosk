import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { createPortal } from 'react-dom';
import { url, useData, useT } from '../data';
import { Btn, Chips, Icon, LangNote, Listen, ScanCode, ScreenHead, TopicTile, Tx, usePages } from '../ui/kit';
import { href, go } from '../router';
import { useCollection, useObjVoice, useTwo, type CollectionObject, type CollectionPhoto } from '../core/collection';
import { NotFound } from '../App';

export const GROUP_ORDER = ['clay', 'metal', 'wood', 'bamboo', 'textile', 'leather', 'stone'];
/** The object's name exactly as the catalogue writes it. Mostly Nepal Bhasa names, some Nepali: not classified, so not tagged as either. */
export function ObjName({ o, as: As = 'b' }: { o: CollectionObject; as?: any }) {
  return <As className="obj-name"><span lang="und-Deva">{o.name.native ?? o.name.raw}</span>{o.name.latin && <small lang="und-Latn">{o.name.latin}</small>}</As>;
}
const Thumb = ({ p, sizes, eager }: { p?: CollectionPhoto; sizes: string; eager?: boolean }) => p
  ? <img src={url(p.small)} srcSet={`${url(p.small)} 520w, ${url(p.large)} 1600w`} sizes={sizes} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
  : <span className="obj-nopic"><Icon name="vessel" /></span>;

/** The Jyapu Samaj Museum collection: every object of the museum's own catalogue, browsed by material. */
export function CollectionScreen({ group: g0 }: { group?: string }) {
  const c = useCollection(); const t = useT(); const two = useTwo(); const [g, setG] = useState<string | null>(g0 && GROUP_ORDER.includes(g0) ? g0 : null);
  const list = useMemo(() => (c?.objects ?? []).filter(o => !g || o.groups.includes(g)), [c, g]); const { page, nav, offset } = usePages(list, 14, g ?? '', 7);
  if (!c) return <div className="collection" aria-busy="true"><ScreenHead title={t('collectionTitle')} /></div>;
  const chips = [{ id: null as string | null, label: <>{t('allMaterials')} <i>{c.objects.length}</i></> }, ...GROUP_ORDER.filter(x => c.groups[x]).map(x => ({ id: x as string | null, label: <>{t('mat_' + x)} <i>{c.groups[x]}</i></> }))];
  const sample = page.map(o => two(o.material)).find(Boolean);
  return <div className="collection">
    <ScreenHead title={<>{t('collectionTitle')} <small>{list.length}</small></>} lede={t('collectionLede')}>{nav}</ScreenHead>
    <Chips items={chips} on={g} set={setG} />
    <div className="obj-grid" data-stagger key={`${g}${offset}`}>{page.map((o, i) => { const m = two(o.material); return <a key={o.id} href={href(`collection/${o.n}`)} className="obj-card" style={{ ['--i' as string]: i }}>
      <span className="obj-pic"><Thumb p={o.photos[0]} sizes="300px" eager={i < 6} />{o.photos.length > 1 && <em dir="ltr"><Icon name="photos" />{o.photos.length}</em>}</span>
      <span className="obj-t"><ObjName o={o} />{m && <Tx txt={m} as="small" className="obj-mat" />}</span></a>; })}</div>
    <footer className="foot obj-foot"><span className="obj-src"><Icon name="frame" />{t('collectionSource')} · {t('collectionNote')}</span>{sample && <LangNote txt={sample} />}<ScanCode qr={c.source.qr} url={c.source.url} title={c.source.title} small /></footer>
  </div>;
}

/** One object: its photographs, the catalogue record as the museum wrote it, its online record and the kiosk topics it belongs to. */
export function ObjectScreen({ n }: { n: string }) {
  const c = useCollection(); const t = useT(); const two = useTwo(); const voiceOf = useObjVoice(); const { byId } = useData(); const [pic, setPic] = useState(0); const [view, setView] = useState(false);
  useEffect(() => { setPic(0); setView(false); }, [n]);
  if (!c) return <div className="object" aria-busy="true" />;
  const i = c.objects.findIndex(o => String(o.n) === n); const o = c.objects[i]; if (!o) return <NotFound />;
  const prev = c.objects[(i - 1 + c.objects.length) % c.objects.length], next = c.objects[(i + 1) % c.objects.length];
  const d = two(o.description); const rel = o.related.map(id => byId.get(id)).filter(Boolean);
  const facts = ([['accessionNo', o.accession], ['material', o.material], ['measurement', o.measurement], ['weight', o.weight], ['condition', o.condition]] as const).map(([k, v]) => [k, two(v), v] as const).filter(([, x]) => x);
  const p = o.photos[pic];
  return <div className="object">
    <section className="obj-stage">
      <button className="obj-big" onClick={() => p && setView(true)} disabled={!p} aria-label={t('zoomIn')}>
        {p ? <img key={p.large} src={url(p.large)} alt="" draggable={false}/> : <span className="obj-nopic"><Icon name="vessel" /><span>{t('noPhoto')}</span></span>}
        {p && <span className="obj-zoom"><Icon name="expand" /></span>}</button>
      {o.photos.length > 1 && <div className="obj-thumbs" role="tablist">{o.photos.map((x, k) => <button key={x.small} role="tab" aria-selected={k === pic} className={k === pic ? 'on' : ''} onClick={() => setPic(k)} aria-label={`${k + 1} / ${o.photos.length}`}><img src={url(x.small)} alt="" draggable={false} /></button>)}</div>}
    </section>
    <section className="obj-info">
      <span className="obj-kicker"><Icon name="vessel" />{t('collectionTitle')} · <span dir="ltr">{o.n} / {c.objects.length}</span></span>
      <ObjName o={o} as="h1" />
      <span className="obj-label">{t('catalogueName')}</span>
      {d && <><Tx txt={d} as="p" className="obj-desc" /><LangNote txt={d} /></>}
      <Listen key={o.id} v={voiceOf(o)} />
      <dl className="obj-facts">{facts.map(([k, x, v]) => <div key={k}><dt>{t(k)}</dt><dd><Tx txt={x!} />{x!.lang === 'ne' && v?.en && <small lang="en">{v.en}</small>}{x!.lang !== 'ne' && v?.ne && <small lang="ne">{v.ne}</small>}</dd></div>)}</dl>
      {rel.length > 0 && <div className="obj-rel"><h2>{t('inThisKiosk')}</h2><div>{rel.map(e => <TopicTile key={e!.id} e={e!} className="obj-reltile" />)}</div>
        <div className="row">{rel.filter(e => e!.storyId).slice(0, 2).map(e => <Btn key={e!.id} icon="play" kind="quiet" to={`story/${e!.storyId}`}>{t('watchStory')}</Btn>)}{rel.flatMap(e => e!.videos).slice(0, 2).map(v => <Btn key={v.id} icon="film" kind="quiet" to={`watch/${v.id}`}>{t('authenticFootage')}</Btn>)}</div></div>}
      <div className="obj-foot2">
        <ScanCode qr={o.qr} url={o.sourceUrl} title={`${o.name.raw ?? ''} · ${c.source.publisher}`} />
        <span className="obj-src"><Icon name="frame" />{t('collectionSource')}<small>{t('collectionNote')}</small></span>
      </div>
      <nav className="obj-nav"><Btn icon="prev" kind="quiet" onClick={() => go(`collection/${prev.n}`)} aria-label={t('previous')}><ObjName o={prev} /></Btn><Btn icon="grid" kind="quiet" to="collection">{t('allObjects')}</Btn><Btn kind="quiet obj-next" onClick={() => go(`collection/${next.n}`)} aria-label={t('next')}><ObjName o={next} /><Icon name="next" /></Btn></nav>
    </section>
    {view && p && <ObjectViewer photos={o.photos} start={pic} title={o.name.raw ?? ''} onClose={() => setView(false)} />}
  </div>;
}

/** Full-screen photograph with pinch, drag and buttons to zoom; the picture keeps its own proportions. */
function ObjectViewer({ photos, start, title, onClose }: { photos: CollectionPhoto[]; start: number; title: string; onClose: () => void }) {
  const t = useT(); const [i, setI] = useState(start); const [v, setV] = useState({ z: 1, x: 0, y: 0 }); const pts = useRef(new Map<number, [number, number]>()); const x0 = useRef(0); const p = photos[i];
  const step = (d: number) => { setI(n => (n + d + photos.length) % photos.length); setV({ z: 1, x: 0, y: 0 }); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const clamp = (z: number, x: number, y: number) => { const m = (z - 1) / 2 * 100; return { z, x: Math.max(-m, Math.min(m, x)), y: Math.max(-m, Math.min(m, y)) }; };
  const move = (e: PE) => { const m = pts.current; const a = m.get(e.pointerId); if (!a) return; const before = [...m.values()]; m.set(e.pointerId, [e.clientX, e.clientY]); const after = [...m.values()];
    if (after.length === 2) { const dist = (q: [number, number][]) => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); setV(s => clamp(Math.max(1, Math.min(4, s.z * dist(after) / dist(before))), s.x, s.y)); }
    else if (v.z > 1) setV(s => clamp(s.z, s.x + (e.clientX - a[0]) / innerWidth * 100, s.y + (e.clientY - a[1]) / innerHeight * 100)); };
  const up = (e: PE) => { pts.current.delete(e.pointerId); if (v.z === 1 && photos.length > 1 && Math.abs(e.clientX - x0.current) > 90) step(e.clientX < x0.current ? 1 : -1); };
  return createPortal(<div className="viewer" role="dialog" aria-modal aria-label={title}>
    <div className="viewer-pic" onPointerDown={e => { x0.current = e.clientX; pts.current.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerMove={move} onPointerUp={up} onPointerCancel={e => pts.current.delete(e.pointerId)}>
      <img key={p.large} src={url(p.large)} alt={title} draggable={false} style={{ transform: `translate(${v.x}%, ${v.y}%) scale(${v.z})` }} /></div>
    <div className="viewer-bar"><Btn icon="prev" kind="glass" onClick={() => step(-1)} aria-label={t('previous')} disabled={photos.length < 2} /><span className="viewer-n" dir="ltr">{i + 1} / {photos.length}</span><Btn icon="next" kind="glass" onClick={() => step(1)} aria-label={t('next')} disabled={photos.length < 2} />
      <div className="viewer-cap"><b lang="und-Deva">{title}</b><span className="credit"><Icon name="frame" size={14} /> {t('collectionSource')}</span></div>
      <Btn icon="minus" kind="glass" onClick={() => setV(s => clamp(Math.max(1, s.z - .6), s.x, s.y))} aria-label={t('zoomOut')} disabled={v.z === 1} /><Btn icon="plus" kind="glass" onClick={() => setV(s => clamp(Math.min(4, s.z + .6), s.x, s.y))} aria-label={t('zoomIn')} disabled={v.z >= 4} /><Btn icon="close" kind="primary" onClick={onClose}>{t('close')}</Btn></div>
  </div>, document.body);
}
