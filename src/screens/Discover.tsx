import { useEffect, useMemo, useRef, useState } from 'react';
import { useData, useT, useText, url } from '../data';
import { Btn, Cover, Credit, Icon, LangNote, Listen, ScreenHead, Tx, usePages } from '../ui/kit';
import { Keyboard } from '../ui/Keyboard';
import { fold } from '../i18n/keyboards';
import { Narrator, LOOKS } from '../components/Narrator';
import { href } from '../router';
import G from '../../content/experience/guides.json';
import { useConfig } from '../core/store';
import { useCollection, useTwo } from '../core/collection';

/** Companions: choose who walks with you; each leads a path of six places and speaks at every stop. */
export function GuidesScreen({ who }: { who?: string }) {
  const { byId } = useData(); const t = useT(); const tx = useText(); const g = G.guides.find(x => x.who === who); const [i, setI] = useState(0); useEffect(() => setI(0), [who]); const idle = () => 0;
  // without the drawn figures, each companion's arch shows a real photograph from the first topic on their walk that has one
  const figures = useConfig().media.characters; const face = (w: string, topics: string[]) => { const f = topics.map(x => byId.get(x)).find(x => x?.photos.hero); return figures || !f ? <Narrator who={w} getTime={idle} visemes={null} speaking={false} /> : <Cover e={f} sizes="240px" />; };
  if (!g) return <div className="guides"><ScreenHead title={t('guides')} lede={t('guidesLede')} />
    <div className="guide-grid" data-stagger>{G.guides.map(x => <a key={x.who} href={href(`guides/${x.who}`)} className="guide"><span className="niche">{face(x.who, x.topics)}</span><span className="guide-t"><b>{t('char_' + x.who)}</b><small>{t('path_' + x.who)}</small></span><span className="guide-go"><Icon name="next" /></span></a>)}</div></div>;
  const path = g.topics.map(x => byId.get(x)!).filter(Boolean); const n = Math.min(i, path.length - 1); const e = path[n]; const v = tx.voice(e.voice);
  return <div className="walk"><div className="walk-pic" key={e.id}><Cover e={e} eager />{e.photos.hero && <Credit p={e.photos.hero} />}</div>
    <section className="walk-t" key={`t${e.id}`}><a className="walk-who" href={href('guides')}><span className="niche">{face(g.who, g.topics)}</span><span><b>{t('char_' + g.who)}</b><small>{t('path_' + g.who)}</small></span></a>
      <small className="eyebrow">{n + 1} / {path.length}</small><Tx txt={tx.title(e)} as="h1" /><Tx txt={tx.summary(e)} as="p" className="walk-sum" /><LangNote txt={tx.summary(e)} /><Listen v={v} />
      <div className="row"><Btn icon="next" kind="primary" to={`topic/${e.id}`}>{t('enter')}</Btn>{e.storyId && <Btn icon="story" to={`story/${e.storyId}`}>{t('watchStory')}</Btn>}</div></section>
    <nav className="path"><ol>{path.map((p, m) => <li key={p.id} className={m === n ? 'on' : m < n ? 'done' : ''}><button onClick={() => setI(m)} aria-current={m === n ? 'step' : undefined}><span className="path-pic"><Cover e={p} sizes="160px" label={false} /></span><Tx txt={tx.title(p)} /></button></li>)}</ol>
      <Btn icon="next" kind="primary" disabled={n >= path.length - 1} onClick={() => setI(n + 1)} aria-label={t('next')} /></nav></div>;
}
export function ConnectionsScreen({ id }: { id?: string }) {
  const { k, byId } = useData(); const t = useT(); const tx = useText(); const c = (id && byId.get(id)) || [...k.entities].sort((a, b) => b.connections.length - a.connections.length)[0]; const { page: ring, nav } = usePages(c.connections.map(x => ({ x, e: byId.get(x.id)! })).filter(x => x.e), 10, c.id, 10);
  const at = (i: number) => { const a = i / ring.length * Math.PI * 2 - Math.PI / 2; return { x: 50 + Math.cos(a) * 41, y: 50 + Math.sin(a) * 39 }; };
  return <div className="web"><ScreenHead title={t('connections')} lede={t('connectionsHint')}>{nav}</ScreenHead><div className="web-g" key={`${c.id}${ring[0]?.e.id}`}><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>{ring.map((r, i) => { const p = at(i); return <line key={r.e.id} x1="50" y1="50" x2={p.x} y2={p.y} style={{ animationDelay: `${i * 45}ms` }} />; })}</svg>
    <a className="node hub" href={href(`topic/${c.id}`)}><Cover e={c} sizes="400px" label={false} /><Tx txt={tx.title(c)} as="b" /><span className="node-go"><Icon name="next" /></span></a>{ring.map((r, i) => { const p = at(i); return <a key={r.e.id} className="node" style={{ insetInlineStart: `${p.x}%`, top: `${p.y}%`, animationDelay: `${120 + i * 45}ms` }} href={href(`connections/${r.e.id}`)}><Cover e={r.e} sizes="200px" label={false} /><Tx txt={tx.title(r.e)} as="b" /></a>; })}</div></div>;
}
export function SearchScreen({ q: q0 }: { q?: string }) {
  const { search, byId, storyById, k, catById } = useData(); const t = useT(); const tx = useText(); const [q, setQ] = useState(q0 ?? '');
  // The index covers the English source, every sourced spelling and transliteration, and the visitor's own language.
  const idx = useMemo(() => search.map(d => {
    const e = d.type === 'topic' ? byId.get(d.id) : undefined, s = d.type === 'story' ? storyById.get(d.id) : undefined; const own = e ? tx.title(e).text : s ? tx.story(s).text : '';
    return { d, title: fold(d.title), own: fold(own), names: fold([d.ne, d.new, e?.i18n.ne?.title, e?.i18n.new?.title, s?.i18n.ne?.title, tx.find(d.title), ...d.alt, ...d.terms].filter(Boolean).join(' ')), body: fold(e ? `${e.i18n.ne?.summary ?? ''} ${tx.summary(e).text}` : '') };
  }), [search, tx.lang]);
  // the Jyapu Samaj Museum's objects: their catalogue names, materials and descriptions in Nepali and English
  const col = useCollection(); const two = useTwo();
  const objIdx = useMemo(() => (col?.objects ?? []).map(o => ({ o, title: fold(`${o.name.native ?? ''} ${o.name.latin ?? ''}`), body: fold(`${o.material?.ne ?? ''} ${o.material?.en ?? ''} ${o.description?.ne ?? ''} ${o.description?.en ?? ''} ${two(o.description)?.text ?? ''}`) })), [col, tx.lang]);
  const res = useMemo(() => { const w = fold(q).split(/\s+/).filter(x => x.length > (/^[a-z0-9]$/.test(x) ? 1 : 0)); if (!w.length) return [];
    const objs = objIdx.map(x => { let s = 0, all = true; for (const a of w) { const n = s; if (x.title.includes(a)) s += x.title.startsWith(a) ? 11 : 7; if (x.body.includes(a)) s += 2; if (s === n) all = false; } return { d: { id: x.o.id, type: 'object' as const, n: x.o.n }, s: all ? s : s / 3 }; });
    return [...idx.map(x => { let s = 0, all = true; for (const a of w) { const n = s; if (x.own.includes(a)) s += x.own.startsWith(a) ? 13 : 9; else if (x.title.includes(a)) s += x.title.startsWith(a) ? 12 : 8; if (x.names.includes(a)) s += 7; if (x.body.includes(a) || x.d.text.includes(a)) s += 2; if (s === n) all = false; } return { d: x.d as typeof x.d & { n?: number }, s: all ? s : s / 3 }; }), ...objs].filter(r => r.s > 1).sort((a, b) => b.s - a.s).slice(0, 48); }, [q, idx, objIdx]); const { page, nav, i: pi } = usePages(res, 6, q);
  return <div className="find"><section className="find-in"><div className={`find-q ${q ? 'has' : ''}`}><Icon name="search" /><input inputMode="none" value={q} onChange={e => setQ(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('search')} />{q && <Btn icon="close" kind="quiet" onClick={() => setQ('')} aria-label={t('clear')} />}</div>
      <Keyboard value={q} onChange={setQ} /></section>
    <section className="find-out">{res.length ? <><ol className="index" data-stagger key={`${q}${pi}`}>{page.map(({ d }) => { if (d.type === 'object') { const o = col!.objects.find(x => x.n === d.n)!; return <li key={d.id}><a href={href(`collection/${o.n}`)}><span className="index-pic index-obj">{o.photos[0] ? <img src={url(o.photos[0].small)} alt="" /> : <Icon name="vessel" />}</span><span className="index-t"><b lang="und-Deva">{o.name.native ?? o.name.raw}{o.name.latin && <small lang="und-Latn"> · {o.name.latin}</small>}</b><i>{t('collectionObject')}</i></span></a></li>; }
      const s = d.type === 'story' ? storyById.get(d.id) : null; const e = byId.get(s ? s.entityId : d.id); if (!e) return null; const ti = s ? tx.story(s) : tx.title(e); return <li key={d.id}><a href={href(s ? `story/${s.id}` : `topic/${e.id}`)}><span className="index-pic"><Cover e={e} sizes="200px" label={false} />{s && <Icon name="play" />}</span><span className="index-t"><Tx txt={ti} as="b" /><i>{s ? t('stories') : tx.cat(catById.get(e.category)!).text}</i></span></a></li>; })}</ol>{nav}</>
      : q.trim() ? <div className="find-none"><span className="find-none-ic"><Icon name="search" /></span><p className="lede">{t('noResults')}</p></div>
      : <><h2 className="find-h">{t('chooseTheme')}</h2><div className="find-cats" data-stagger>{k.categories.map(c => <a key={c.id} href={href(`category/${c.id}`)}><Tx txt={tx.cat(c)} /></a>)}</div></>}</section></div>;
}
/** QA only (not linked): every narrator with a synthetic mouth-shape loop. */
export function CharactersScreen() {
  const t = useT(); const t0 = useRef(performance.now()); const seq = 'XAMEOLASFAEXOMAELSX'; const demo = Array.from({ length: 400 }, (_, i) => [i * .11, seq[i % seq.length]] as [number, string]);
  return <div className="guides"><ScreenHead title={t('guides')} /><div className="guide-qa">{Object.keys(LOOKS).map(k => <figure key={k}><span className="niche"><Narrator who={k} getTime={() => (performance.now() - t0.current) / 1000 % 44} visemes={demo} speaking /></span><figcaption>{t('char_' + k)}</figcaption></figure>)}</div></div>;
}
export { url };
