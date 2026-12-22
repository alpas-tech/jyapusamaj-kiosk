import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react';
import { useData, useLang, useT, useText, htmlLang, url } from '../data';
import { Btn, Chips, Cover, Icon, LivingPhoto, Credit, Listen, Rail, ScreenHead, Tx, LangNote, usePages } from '../ui/kit';
import { href, go } from '../router';
import cal from '../../content/experience/calendar.json'; import places from '../../content/map/places.json'; import base from '../../content/map/basemaps.json';

const ERAS: [string, number, number][] = [['era1', -3000, 999], ['era2', 1000, 1499], ['era3', 1500, 1768], ['era4', 1769, 1950], ['era5', 1951, 3000]];
/** A river of time: choose an era, then read its events as cards on a line; the chosen event leads with its photograph. */
export function TimelineScreen() {
  const { k, catById, byId } = useData(); const t = useT(); const tx = useText(); const [era, setEra] = useState(2); const [cat, setCat] = useState<string | null>(null); const [sel, setSel] = useState(0);
  const inEra = k.timeline.filter(e => e.sortYear >= ERAS[era][1] && e.sortYear <= ERAS[era][2]); const list = inEra.filter(e => !cat || e.category === cat); const si = Math.min(sel, list.length - 1); const cur = list[si]; const ent = cur && byId.get(cur.entityId);
  const cats = [...new Set(inEra.map(e => e.category))]; const c = cur && catById.get(cur.category);
  return <div className="time">
    <ScreenHead title={t('timeline')}><nav className="eras seg">{ERAS.map(([n], i) => { const c = k.timeline.filter(e => e.sortYear >= ERAS[i][1] && e.sortYear <= ERAS[i][2]).length; return <button key={n} className={i === era ? 'on' : ''} aria-pressed={i === era} onClick={() => { setEra(i); setSel(0); setCat(null); }}><b>{t(n)}</b><small dir="ltr">{c}</small></button>; })}</nav></ScreenHead>
    <Chips items={[{ id: null, label: t('allThemes') }, ...cats.map(c => ({ id: c, label: <Tx txt={tx.cat(catById.get(c)!)} /> }))]} on={cat} set={v => { setCat(v); setSel(0); }} />
    {cur && ent && <section className="time-now" key={`${era}${si}${cat}`}>
      <div className="time-text">{c && <Tx txt={tx.cat(c)} as="span" className="eyebrow" />}<span className="time-date">{tx.or(cur.date, cur.ne?.date).text}</span><Tx txt={tx.or(cur.label, cur.ne?.label)} as="p" /><div className="row"><Btn icon="next" kind="primary" to={`topic/${ent.id}`}>{tx.title(ent).text}</Btn></div></div>
      <div className="time-pic">{ent.photos.hero ? <><LivingPhoto p={ent.photos.hero} playing /><span className="time-credit"><Credit p={ent.photos.hero} animated /></span></> : <Cover e={ent} />}</div></section>}
    <Rail className="time-rail" resetKey={`${era}${cat}`}><ol className="river">{list.map((e, i) => <li key={i} className={i === si ? 'on' : ''}><button aria-pressed={i === si} onClick={() => setSel(i)}><b>{tx.or(e.date, e.ne?.date).text}</b><Tx txt={tx.or(e.label, e.ne?.label)} /></button></li>)}</ol></Rail></div>;
}
/** The Nepal Sambat year as a wheel of twelve moons; the chosen moon turns to the top. */
export function CalendarScreen({ month }: { month?: string }) {
  const { byId } = useData(); const t = useT(); const tx = useText(); const g = new Date().getMonth() + 1, late = new Date().getDate() > 15 ? 1 : 0;
  const guess = cal.months.find(m => m.greg[late ? 0 : 1] === g)?.n ?? 1; const n = Math.max(1, Math.min(12, +(month ?? guess) || guess)); const m = cal.months[n - 1]; const all = m.topics.map(x => byId.get(x)!).filter(Boolean);
  const lead = all.find(e => e.photos.hero) ?? all[0]; const rest = all.filter(e => e !== lead); const { page, nav } = usePages(rest, 4, String(n), 2);
  const { lang } = useLang(); const months = ([a, b]: number[]) => { const f = new Intl.DateTimeFormat(htmlLang(lang === 'new' ? 'ne' : lang), { month: 'short', timeZone: 'UTC', numberingSystem: 'latn' }); return `${f.format(Date.UTC(2024, a - 1, 9))} – ${f.format(Date.UTC(2024, b - 1, 9))}`; };
  const pick = (x: number) => { history.replaceState(null, '', `#/calendar/${(x + 11) % 12 + 1}`); dispatchEvent(new HashChangeEvent('hashchange')); };
  return <div className="cal">
    <div className="cal-wheel"><div className="wheel" role="radiogroup" aria-label={t('calendar')}>{cal.months.map((x, i) => { const a = (i - n + 1) / 12 * Math.PI * 2 - Math.PI / 2; const f = x.n === n; return <button key={x.n} role="radio" aria-checked={f} className={`moon ${f ? 'on' : ''}`} style={{ left: `${50 + Math.cos(a) * 41}%`, top: `${50 + Math.sin(a) * 41}%` }} onClick={() => pick(x.n)}><b lang="new">{x.new}</b><small>{x.rom}</small></button>; })}
      <div className="wheel-hub"><div className="wheel-name" key={n}><small>{t('monthN')} <span dir="ltr">{n}</span></small><b lang="new">{m.new}</b><span>{m.rom}</span><em>{months(m.greg)}</em></div>
        <div className="wheel-nav"><Btn icon="prev" onClick={() => pick(n - 1)} aria-label={t('previous')} /><Btn icon="next" onClick={() => pick(n + 1)} aria-label={t('next')} /></div></div></div></div>
    <section className="cal-list"><ScreenHead title={t('calendar')} lede={t('calendarNote')} />
      <div className={`cal-cards ${rest.length ? '' : 'only'}`} key={n}>
        {lead && <a href={href(`topic/${lead.id}`)} className="tile cal-lead"><Cover e={lead} eager /><span className="tile-t"><Tx txt={tx.title(lead)} as="b" /><Tx txt={tx.summary(lead)} as="small" />{lead.photos.hero && <Credit p={lead.photos.hero} />}</span></a>}
        {rest.length > 0 && <ol className="index cal-index" data-stagger>{page.map(e => { const ti = tx.title(e); return <li key={e.id}><a href={href(`topic/${e.id}`)}><span className="index-pic"><Cover e={e} sizes="200px" label={false} /></span><span className="index-t"><Tx txt={ti} as="b" /><Tx txt={tx.summary(e)} as="small" /></span></a></li>; })}</ol>}</div>
      <footer className="cal-foot">{lead && <LangNote txt={tx.summary(lead)} />}{nav}</footer></section></div>;
}
const merc = (la: number) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360));
/** Offline map of Patan and the valley: drag, pinch or use the buttons; every pin opens its topic in the side card. */
export function MapScreen({ which }: { which?: string }) {
  const name = which === 'valley' ? 'valley' : 'patan'; const M = base.maps[name]; const { byId } = useData(); const t = useT(); const tx = useText(); const list = places.places.filter(p => p.map === name && byId.has(p.id)); const [sel, setSel] = useState<string | null>(null); const e = sel ? byId.get(sel) : null;
  const [v, setV] = useState({ z: 1.15, x: 0, y: 0 }); const box = useRef<HTMLDivElement>(null); const pts = useRef(new Map<number, [number, number]>()); const moved = useRef(false);
  const pos = useMemo(() => new Map(list.map(p => [p.id, { x: (p.lon - M.bbox.w) / (M.bbox.e - M.bbox.w) * 100, y: (merc(M.bbox.n) - merc(p.lat)) / (merc(M.bbox.n) - merc(M.bbox.s)) * 100 }])), [name]);
  const clamp = (z: number, x: number, y: number) => { z = Math.max(1, Math.min(5, z)); const b = box.current; const W = b?.clientWidth ?? 1920, H = b?.clientHeight ?? 976; const w = Math.max(W, H * M.width / M.height), h = w * M.height / M.width; const mx = Math.max(0, (w * z - W) / 2), my = Math.max(0, (h * z - H) / 2); return { z, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }; };
  const focus = (id: string) => { const p = pos.get(id)!; const b = box.current!; const w = Math.max(b.clientWidth, b.clientHeight * M.width / M.height), h = w * M.height / M.width; setSel(id); setV(s => { const z = Math.max(s.z, name === 'patan' ? 2 : 1.6); return clamp(z, -(p.x - 50) / 100 * w * z, -(p.y - 50) / 100 * h * z); }); };
  const move = (ev: PE) => { const m = pts.current, a = m.get(ev.pointerId); if (!a) return; const q0 = [...m.values()]; m.set(ev.pointerId, [ev.clientX, ev.clientY]); const q = [...m.values()]; const d = (r: number[][]) => Math.hypot(r[0][0] - r[1][0], r[0][1] - r[1][1]); if (Math.hypot(ev.clientX - a[0], ev.clientY - a[1]) > 3) moved.current = true;
    setV(s => q.length === 2 ? clamp(s.z * d(q) / d(q0), s.x, s.y) : clamp(s.z, s.x + ev.clientX - a[0], s.y + ev.clientY - a[1])); };
  const to = (w: string) => { setSel(null); setV({ z: 1.15, x: 0, y: 0 }); go(`map/${w}`); };
  return <div className="map">
    <ScreenHead title={t('map')}><div className="seg"><button className={name === 'patan' ? 'on' : ''} aria-pressed={name === 'patan'} onClick={() => to('patan')}>{t('mapPatan')}</button><button className={name === 'valley' ? 'on' : ''} aria-pressed={name === 'valley'} onClick={() => to('valley')}>{t('mapValley')}</button></div></ScreenHead>
    <div className="map-body">
      <div className="map-frame"><div className="map-box" ref={box} onPointerDown={ev => { moved.current = false; pts.current.set(ev.pointerId, [ev.clientX, ev.clientY]); }} onPointerMove={move} onPointerUp={ev => pts.current.delete(ev.pointerId)} onPointerCancel={ev => pts.current.delete(ev.pointerId)} onPointerLeave={ev => pts.current.delete(ev.pointerId)} onWheel={ev => setV(s => clamp(s.z * (ev.deltaY < 0 ? 1.12 : .89), s.x, s.y))}>
        <div className="map-in" key={name} style={{ aspectRatio: `${M.width} / ${M.height}`, transform: `translate(calc(-50% + ${v.x}px), calc(-50% + ${v.y}px)) scale(${v.z})`, '--z': 1 / v.z, '--ar': M.width / M.height } as CSSProperties}><img src={url(M.file)} alt="" draggable={false} />
          {list.map(p => { const x = pos.get(p.id)!; const en = byId.get(p.id)!; return <button key={p.id} className={`pin ${sel === p.id ? 'on' : ''} ${v.z > 2.8 || sel === p.id || name === 'valley' ? 'named' : ''}`} style={{ left: `${x.x}%`, top: `${x.y}%` }} onClick={() => !moved.current && focus(p.id)} aria-label={tx.title(en).text} aria-pressed={sel === p.id}><i><Icon name="pin" /></i><Tx txt={tx.title(en)} /></button>; })}</div></div>
        <div className="map-zoom"><Btn icon="plus" kind="glass" onClick={() => setV(s => clamp(s.z * 1.4, s.x * 1.4, s.y * 1.4))} aria-label={t('zoomIn')} /><Btn icon="minus" kind="glass" onClick={() => setV(s => clamp(s.z / 1.4, s.x / 1.4, s.y / 1.4))} aria-label={t('zoomOut')} /></div>
        <small className="map-attr" dir="ltr">© OpenStreetMap contributors, ODbL</small></div>
      <aside className={`map-card ${e ? 'open' : ''}`}>{e ? <div className="map-detail" key={e.id}><span className="map-pic"><Cover e={e} sizes="560px" /><Btn icon="close" kind="glass" className="map-x" onClick={() => setSel(null)} aria-label={t('close')} /></span>{e.photos.hero && <Credit p={e.photos.hero} />}<Tx txt={tx.title(e)} as="h2" /><Tx txt={tx.summary(e)} as="p" /><LangNote txt={tx.summary(e)} /><Listen v={tx.voice(e.voice)} /><Btn icon="next" kind="primary" to={`topic/${e.id}`}>{t('enter')}</Btn></div>
        : <ol data-stagger key={name}>{list.map(p => <li key={p.id}><button onClick={() => focus(p.id)}><i><Icon name="pin" /></i><Tx txt={tx.title(byId.get(p.id)!)} /></button></li>)}</ol>}</aside></div></div>;
}
