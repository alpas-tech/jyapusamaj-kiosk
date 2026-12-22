// Full-screen photograph viewer (pinch, drag, step) and the video stage with large touch controls.
// Both render into <body>: a screen that is still animating would otherwise become their containing block and clip them.
import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import { createPortal } from 'react-dom';
import type { Entity, Photo, Recording, VideoClip, Lang } from '../types';
import { url, useT, useText, useLang, langName, htmlLang } from '../data';
import { Btn, Icon, mmss, Tx, ScanCode } from './kit';
import { Credit, useAudioClock } from '../components/media';
import { VolumeControl } from '../App';
import { href } from '../router';
import { useSettings } from '../core/store';

export function PhotoViewer({ list, start, onClose }: { list: { p: Photo; e: Entity }[]; start: number; onClose: () => void }) {
  const t = useT(); const tx = useText(); const [i, setI] = useState(start); const [v, setV] = useState({ z: 1, x: 0, y: 0 }); const pts = useRef(new Map<number, [number, number]>()); const { p, e } = list[i];
  const go = (d: number) => { setI(n => (n + d + list.length) % list.length); setV({ z: 1, x: 0, y: 0 }); };
  useEffect(() => { const k = (x: KeyboardEvent) => { if (x.key === 'Escape') onClose(); if (x.key === 'ArrowRight') go(1); if (x.key === 'ArrowLeft') go(-1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const clamp = (z: number, x: number, y: number) => { const m = (z - 1) / 2 * 100; return { z, x: Math.max(-m, Math.min(m, x)), y: Math.max(-m, Math.min(m, y)) }; };
  const move = (ev: PE) => { const m = pts.current; const a = m.get(ev.pointerId); if (!a) return; const before = [...m.values()]; m.set(ev.pointerId, [ev.clientX, ev.clientY]); const after = [...m.values()];
    if (after.length === 2) { const d = (q: [number, number][]) => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); setV(s => clamp(Math.max(1, Math.min(4, s.z * d(after) / d(before))), s.x, s.y)); }
    else if (v.z > 1) setV(s => clamp(s.z, s.x + (ev.clientX - a[0]) / innerWidth * 100, s.y + (ev.clientY - a[1]) / innerHeight * 100)); };
  const x0 = useRef(0); const up = (ev: PE) => { pts.current.delete(ev.pointerId); if (v.z === 1 && Math.abs(ev.clientX - x0.current) > 90) go(ev.clientX < x0.current ? 1 : -1); };
  return createPortal(<div className="viewer" role="dialog" aria-modal aria-label={p.caption}>
    <div className="viewer-pic" onPointerDown={ev => { x0.current = ev.clientX; pts.current.set(ev.pointerId, [ev.clientX, ev.clientY]); }} onPointerMove={move} onPointerUp={up} onPointerCancel={ev => pts.current.delete(ev.pointerId)}>
      <img key={p.id} src={url(p.webp?.master ?? p.master)} onError={ev => { const el = ev.currentTarget; if (!el.src.endsWith('.jpg')) el.src = url(p.master); }} alt={p.caption} draggable={false} style={{ transform: `translate(${v.x}%, ${v.y}%) scale(${v.z})` }} /></div>
    <div className="viewer-bar"><Btn icon="prev" kind="glass" onClick={() => go(-1)} aria-label={t('previous')} disabled={list.length < 2} /><span className="viewer-n" dir="ltr">{i + 1} / {list.length}</span><Btn icon="next" kind="glass" onClick={() => go(1)} aria-label={t('next')} disabled={list.length < 2} />
      <div className="viewer-cap"><a href={href(`topic/${e.id}`)} onClick={onClose}><Tx txt={tx.title(e)} as="b" /></a><Tx txt={tx.or(p.caption, p.captionNe)} /><Credit p={p} /><ScanCode qr={p.qr} url={p.sourceUrl} title={p.caption} /></div>
      <Btn icon="minus" kind="glass" onClick={() => setV(s => clamp(Math.max(1, s.z - .6), s.x, s.y))} aria-label={t('zoomOut')} disabled={v.z === 1} /><Btn icon="plus" kind="glass" onClick={() => setV(s => clamp(Math.min(4, s.z + .6), s.x, s.y))} aria-label={t('zoomIn')} disabled={v.z >= 4} /><Btn icon="close" kind="primary" onClick={onClose}>{t('close')}</Btn></div>
  </div>, document.body);
}
export function Seek({ now, total, onSeek, marks = [] }: { now: number; total: number; onSeek: (s: number) => void; marks?: number[] }) {
  const t = useT(); const ref = useRef<HTMLDivElement>(null); const drag = useRef(false); const at = (e: PE) => { const r = ref.current!.getBoundingClientRect(); onSeek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * total); };
  return <div className="seek" ref={ref} role="slider" tabIndex={0} aria-label={t('position')} aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(now)} aria-valuetext={mmss(now)}
    onKeyDown={e => { if (e.key === 'ArrowRight') { e.stopPropagation(); onSeek(Math.min(total, now + 5)); } if (e.key === 'ArrowLeft') { e.stopPropagation(); onSeek(Math.max(0, now - 5)); } }}
    onPointerDown={e => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={e => drag.current && at(e)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
    <span className="seek-track"><i style={{ width: `${total ? now / total * 100 : 0}%` }} />{marks.map(m => <em key={m} style={{ left: `${m / total * 100}%` }} />)}</span></div>;
}
export const SPEEDS = [1, 1.25, 0.8];
/** Plays a licensed clip or a rendered film, with captions, seeking, speed and automatic return. */
export function VideoStage({ v, onClose, films }: { v?: VideoClip; onClose: () => void; films?: { title: string; file: string; subtitles: string | null; lang: Lang } }) {
  const t = useT(); const tx = useText(); const { lang } = useLang(); const { captions } = useSettings(); const el = useRef<HTMLVideoElement>(null); const now = useAudioClock(el as any); const [on, setOn] = useState(false); const [dur, setDur] = useState(v?.duration ?? 0); const [sp, setSp] = useState(0); const [bad, setBad] = useState(false); const [ended, setEnded] = useState(false); const [ui, setUi] = useState(true); const hide = useRef<number>();
  const wake = () => { setUi(true); clearTimeout(hide.current); hide.current = window.setTimeout(() => { if (el.current && !el.current.paused) setUi(false); }, 4000); };
  useEffect(() => { wake(); el.current?.play().catch(() => {}); return () => clearTimeout(hide.current); }, []);
  useEffect(() => { if (el.current) el.current.playbackRate = SPEEDS[sp]; }, [sp]);
  useEffect(() => { if (!ended) return; const id = setTimeout(onClose, 12000); return () => clearTimeout(id); }, [ended]);
  useEffect(() => { const tr = el.current?.textTracks[0]; if (tr) tr.mode = captions ? 'showing' : 'hidden'; }, [captions, on]);
  const toggle = () => { const m = el.current!; setEnded(false); m.paused ? m.play().catch(() => {}) : m.pause(); wake(); };
  const file = v?.file ?? films!.file; const [full] = useState(() => !!document.querySelector('.shell.immersive'));
  return createPortal(<div className={`vstage ${full ? 'vs-full' : ''} ${ui || !on ? 'ui' : ''}`} onPointerMove={wake} onPointerDown={wake} role="dialog" aria-modal aria-label={v?.title ?? films!.title}>
    {bad ? <div className="center-panel"><h1>{t('mediaError')}</h1><p>{t('mediaErrorText')}</p><div className="row"><Btn icon="replay" onClick={() => setBad(false)}>{t('tryAgain')}</Btn><Btn icon="close" kind="primary" onClick={onClose}>{t('close')}</Btn></div></div>
      : <video ref={el} src={url(file)} poster={v ? url(v.poster) : undefined} playsInline autoPlay onClick={toggle} onPlay={() => { setOn(true); wake(); }} onPause={() => setOn(false)} onLoadedMetadata={e => setDur(e.currentTarget.duration)} onEnded={() => { setOn(false); setEnded(true); setUi(true); }} onError={() => setBad(true)}>{films?.subtitles && <track kind="subtitles" src={url(films.subtitles)} srcLang={htmlLang(films.lang)} label={langName(films.lang)} default={captions} />}</video>}
    <div className="vs-top"><div><h1>{v ? tx.more(v.title).text : films!.title}</h1><small>{v ? <>{t('authenticVideo')} · {tx.more(v.place).text}{v.recorded && ` · ${v.recorded.slice(0, 4)}`} · {v.creator} · {v.licence} · {v.source}</> : <>{t('storyFilm')} · {langName(films!.lang)}{films!.lang !== lang && ` · ${t('filmLangNote')}`} · {t('syntheticVoice')}</>}</small></div><Btn icon="close" kind="primary" onClick={onClose}>{t('close')}</Btn></div>
    {!bad && <div className="vs-bar media-bar"><Btn icon={ended ? 'replay' : on ? 'pause' : 'play'} kind="primary big" onClick={toggle} aria-label={t(on ? 'pause' : 'play')} /><span className="bar-sep" /><span className="bar-line" dir="ltr"><span className="time">{mmss(now)}</span><Seek now={now} total={dur} onSeek={s => { if (el.current) el.current.currentTime = s; setEnded(false); }} /><span className="time">{mmss(dur)}</span></span><span className="bar-sep" /><Btn icon="speed" kind="glass" onClick={() => setSp((sp + 1) % SPEEDS.length)} aria-label={t('speed')}>{SPEEDS[sp]}×</Btn><VolumeControl /></div>}
  </div>, document.body);
}
export function RecordingCard({ r, big = false }: { r: Recording; big?: boolean }) {
  const t = useT(); const tx = useText(); const el = useRef<HTMLAudioElement>(null); const [on, setOn] = useState(false); const now = useAudioClock(el);
  return <div className={`rec ${big ? 'rec-big' : ''} ${on ? 'on' : ''}`}><audio ref={el} src={url(r.file)} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} />
    <button onClick={() => { const a = el.current!; a.paused ? a.play().catch(() => {}) : a.pause(); }} aria-pressed={on}><Icon name={on ? 'pause' : 'play'} /><span><b>{tx.more(r.title).text}</b><small>{t('authenticRecording')} · {mmss(on ? now : r.duration)}</small></span></button>
    {(big || on) && <Seek now={now} total={r.duration} onSeek={s => { if (el.current) el.current.currentTime = s; }} />}{big && <Tx txt={tx.more(r.description)} as="p" />}<small className="credit">{tx.more(r.place).text}{r.recorded && ` · ${r.recorded.slice(0, 4)}`} · {r.recordist} · {r.licence.replace(/ \(.*$/, '')}</small></div>;
}
