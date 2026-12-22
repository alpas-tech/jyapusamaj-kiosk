import { useEffect, useState, type CSSProperties } from 'react';
import type { Entity } from '../types';
import { useT, useText, url } from '../data';
import { Btn, Icon, Picture, Credit, Tx } from './kit';
/** Look closely: the researched features of an object as touch points on its labelled reconstruction drawing.
 *  Points sit on the drawing's own coordinates, so the drawing area keeps left-to-right order in every language. */
export function Anatomy({ e }: { e: Entity }) {
  const t = useT(); const tx = useText(); const pins = e.hotspots.filter(h => h.x !== null); const drawn = pins.length > 1; const p = e.photos.hero;
  const [i, setI] = useState<number>(0); useEffect(() => setI(0), [e.id]); const ne = tx.long(e)?.features; const lab = (h: { label: string }, n: number) => tx.or(h.label, ne?.[n]);
  return <div className="anatomy"><figure>{drawn || !p ? <><div className="anat-art" dir="ltr"><img src={url(e.illustration)} alt={e.visual.caption} draggable={false} />
    {drawn && e.hotspots.map((h, n) => h.x === null ? null : <button key={n} className={`spot ${i === n ? 'on' : ''}`} style={{ insetInlineStart: `${h.x * 100}%`, top: `${h.y! * 100}%`, '--i': n } as CSSProperties} onClick={() => setI(n)} aria-label={lab(h, n).text} aria-pressed={i === n}>{n + 1}</button>)}</div>
    <figcaption>{t('reconstruction')}</figcaption></> : <><Picture p={p} sizes="50vw" /><figcaption><Credit p={p} /></figcaption></>}</figure>
    <ol>{e.hotspots.map((h, n) => <li key={n}><button className={i === n ? 'on' : ''} aria-pressed={i === n} onClick={() => setI(n)}><i>{n + 1}</i><Tx txt={lab(h, n)} /></button></li>)}</ol></div>;
}
/** One step at a time, large enough to follow from a group. */
export function Steps({ e }: { e: Entity }) {
  const t = useT(); const tx = useText(); const ne = tx.long(e)?.steps; const s = (e.process ?? []).map((x, i) => ({ step: tx.or(x.step, ne?.[i]?.[0]), detail: tx.or(x.detail ?? '', ne?.[i]?.[1]) })); const [i, setI] = useState(0); useEffect(() => setI(0), [e.id]); if (!s.length) return null; const c = s[Math.min(i, s.length - 1)];
  return <div className="steps" style={{ '--p': (i + 1) / s.length } as CSSProperties}><div className="steps-n" key={`n${i}`}>{i + 1}</div><div className="steps-b" key={i}><Tx txt={c.step} as="h3" /><Tx txt={c.detail} as="p" /></div>
    <div className="steps-nav"><Btn icon="prev" kind="quiet" disabled={!i} onClick={() => setI(i - 1)} aria-label={t('previous')} /><ol>{s.map((x, n) => <li key={n}><button className={n === i ? 'on' : n < i ? 'done' : ''} onClick={() => setI(n)} aria-label={x.step.text} aria-current={n === i ? 'step' : undefined}>{n < i ? <Icon name="check" /> : n + 1}</button></li>)}</ol><Btn icon="next" kind="quiet" disabled={i >= s.length - 1} onClick={() => setI(i + 1)} aria-label={t('next')} /></div></div>;
}
