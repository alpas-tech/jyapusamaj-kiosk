import { useEffect, useState } from 'react';
import type { Entity } from '../types';
import { useT, useText, url } from '../data';
import { Btn, Icon, Picture, Credit } from './kit';
/** Look closely: the researched features of an object as touch points on its labelled reconstruction drawing. */
export function Anatomy({ e }: { e: Entity }) {
  const t = useT(); const tx = useText(); const pins = e.hotspots.filter(h => h.x !== null); const drawn = pins.length > 1; const p = e.photos.hero;
  const [i, setI] = useState<number>(0); useEffect(() => setI(0), [e.id]); const ne = tx.long(e)?.features;
  return <div className="anatomy"><figure>{drawn || !p ? <><img src={url(e.illustration)} alt={e.visual.caption} draggable={false} />
    {drawn && e.hotspots.map((h, n) => h.x === null ? null : <button key={n} className={`spot ${i === n ? 'on' : ''}`} style={{ left: `${h.x * 100}%`, top: `${h.y! * 100}%` }} onClick={() => setI(n)} aria-label={h.label}>{n + 1}</button>)}
    <figcaption>{t('reconstruction')}</figcaption></> : <><Picture p={p} sizes="50vw" /><figcaption><Credit p={p} /></figcaption></>}</figure>
    <ol>{e.hotspots.map((h, n) => <li key={n}><button className={i === n ? 'on' : ''} onClick={() => setI(n)}><i>{n + 1}</i><span lang={ne ? 'ne' : 'en'}>{ne?.[n] ?? h.label}</span></button></li>)}</ol></div>;
}
/** One step at a time, large enough to follow from a group. */
export function Steps({ e }: { e: Entity }) {
  const t = useT(); const tx = useText(); const ne = tx.long(e)?.steps; const lg = ne ? 'ne' : 'en'; const s = (e.process ?? []).map((x, i) => ne?.[i] ? { step: ne[i][0], detail: ne[i][1] } : x); const [i, setI] = useState(0); useEffect(() => setI(0), [e.id]); if (!s.length) return null; const c = s[Math.min(i, s.length - 1)];
  return <div className="steps"><div className="steps-n" key={`n${i}`}>{i + 1}</div><div className="steps-b" key={i}><h3 lang={lg}>{c.step}</h3><p lang={lg}>{c.detail}</p></div>
    <div className="steps-nav"><Btn icon="prev" kind="quiet" disabled={!i} onClick={() => setI(i - 1)} aria-label={t('previous')} /><ol>{s.map((x, n) => <li key={n}><button className={n === i ? 'on' : n < i ? 'done' : ''} onClick={() => setI(n)} aria-label={x.step}>{n < i ? <Icon name="check" /> : n + 1}</button></li>)}</ol><Btn icon="next" kind="quiet" disabled={i >= s.length - 1} onClick={() => setI(i + 1)} aria-label={t('next')} /></div></div>;
}
