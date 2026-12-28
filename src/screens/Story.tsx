// Story player. One timeline per language: the lengths of the recorded scene narrations. Subtitles, lip sync,
// picture changes and the seek bar all read the narration clock, so there are no estimated timings anywhere.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useData, useT, useText, url, useLang, htmlLang } from '../data';
import { go } from '../router';
import { Btn, Icon, LangNote, Credit, Tx, mmss } from '../ui/kit';
import { Seek, SPEEDS, VideoStage } from '../ui/Viewer';
import { quality, Subtitle, loadTiming, useAudioClock, Picture, type Timing } from '../components/media';
import { Narrator } from '../components/Narrator';
import { LangSwitch, VolumeControl, NotFound } from '../App';
import { set, useSettings, useConfig } from '../core/store';
import { playBed, duck, stopBed, allowedBed } from '../components/bed';
import type { Photo, Story, Entity } from '../types';

// A scene shows its own photograph; otherwise one of the topic's, but never the picture of the scene before: then the scene's
// own labelled drawing tells its part instead, so a story with one photograph is not the same image five times.
function sceneVisual(s: Story, e: Entity, n: number): { photo: Photo | null; image: string } {
  const sc = s.scenes[n]; if (sc.photo) return { photo: sc.photo, image: sc.image };
  const pool = [e.photos.hero, ...e.photos.gallery].filter(Boolean) as Photo[]; const p = pool.length ? pool[n % pool.length] : null;
  const before = n > 0 ? sceneVisual(s, e, n - 1).photo : null;
  return { photo: p && before && p.id === before.id && sc.image ? null : p, image: sc.image };
}
const RETURN = 15;
/** One camera move per scene, the length of its narration, so each shot lands instead of looping. Always a rigid move of the whole
 *  photograph (≤ 8 % zoom); upright and square photographs are shown whole over a soft fill of themselves, so no one is cropped. */
const hash = (x: string) => [...x].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function Shot({ p, move, dur, playing }: { p: Photo; move: number; dur: number; playing: boolean }) {
  const fit = p.w / p.h < 1.25; const moving = quality() !== 'low';
  return <div className={`shot ${fit ? 'shot-fit' : ''} ${moving ? `mv mv${move}` : ''}`} style={{ ['--shot' as string]: `${Math.max(6, dur + 1.5)}s`, ['--ps' as string]: playing ? 'running' : 'paused' }}>
    {fit && <div className="shot-fill" aria-hidden="true"><img src={url(p.webp?.small ?? p.small)} alt="" /></div>}<Picture p={p} eager /></div>;
}
export function StoryPlayer({ id }: { id: string }) { const { storyById } = useData(); const s = storyById.get(id); return s ? <Player key={s.id} s={s} /> : <NotFound />; }
function Player({ s }: { s: Story }) {
  const { byId } = useData(); const t = useT(); const tx = useText(); const { lang } = useLang(); const { captions, reduced } = useSettings(); const e = byId.get(s.entityId)!;
  const [n, setN] = useState(0); const [playing, setPlaying] = useState(true); const [ended, setEnded] = useState(false); const [timing, setTiming] = useState<Timing | null>(null);
  const [sp, setSp] = useState(0); const [bad, setBad] = useState(false); const [ui, setUi] = useState(true); const [left, setLeft] = useState(RETURN); const [film, setFilm] = useState(false); const [full, setFull] = useState(false);
  const audio = useRef<HTMLAudioElement>(null); const now = useAudioClock(audio); const pending = useRef<number | null>(null); const hide = useRef<number>(); const retry = useRef(0);
  const voices = useMemo(() => s.scenes.map(sc => tx.voice(sc.voice)), [s, lang]); const starts = useMemo(() => { let a = 0; return voices.map(v => { const x = a; a += v?.duration ?? 6; return x; }); }, [voices]);
  const total = starts[starts.length - 1] + (voices[voices.length - 1]?.duration ?? 6); const v = voices[n]; const scene = s.scenes[n]; const figures = useConfig().media.characters; const rec = (v as any)?.label === 'recorded-voice';
  // Changing language keeps the scene and the same fraction of it; each language has its own measured length.
  const frac = useRef(0); const lastLang = useRef(lang); if (v && lastLang.current === lang) frac.current = Math.min(.98, now / v.duration);
  useEffect(() => { if (lastLang.current !== lang) { lastLang.current = lang; pending.current = frac.current * (voices[n]?.duration ?? 0); } }, [lang]);
  useEffect(() => { let ok = true; setTiming(null); setBad(false); loadTiming(v?.timing ?? null).then(x => ok && setTiming(x)); return () => { ok = false; }; }, [v?.audio]);
  const start = () => { const a = audio.current; if (!a) return; if (pending.current !== null) { a.currentTime = pending.current; pending.current = null; } a.playbackRate = SPEEDS[sp]; if (playing && !ended) a.play().catch(() => setPlaying(false)); };
  useEffect(() => { const a = audio.current; if (!a) return; a.playbackRate = SPEEDS[sp]; if (playing && !ended) a.play().catch(() => setPlaying(false)); else a.pause(); }, [playing, ended, sp]);
  // The next scene's sound is fetched before it is needed.
  useEffect(() => { const x = voices[n + 1]; if (x) { fetch(url(x.audio)).catch(() => {}); loadTiming(x.timing); } }, [n, voices]);
  useEffect(() => { playBed(allowedBed(s.bed)); return () => { stopBed(); }; }, [s.id]); useEffect(() => { duck(playing && !ended); }, [playing, ended]);
  const close = () => go(`topic/${e.id}`);
  useEffect(() => { if (!ended) return; setLeft(RETURN); const id = setInterval(() => setLeft(x => { if (x <= 1) { clearInterval(id); close(); } return x - 1; }), 1000); return () => clearInterval(id); }, [ended]);
  const wake = () => { setUi(true); clearTimeout(hide.current); hide.current = window.setTimeout(() => setUi(false), 5000); }; useEffect(() => { wake(); return () => clearTimeout(hide.current); }, []);
  const to = (i: number, at = 0) => { setEnded(false); if (i === n) { if (audio.current) audio.current.currentTime = at; } else { pending.current = at; setN(i); } };
  const next = () => n < s.scenes.length - 1 ? to(n + 1) : (setEnded(true), setPlaying(false)); const prev = () => now > 3 || n === 0 ? to(n, 0) : to(n - 1);
  const seek = (x: number) => { let i = starts.length - 1; while (i > 0 && starts[i] > x) i--; to(i, x - starts[i]); };
  const toggle = () => { if (ended) { to(0); setPlaying(true); } else setPlaying(p => !p); };
  useEffect(() => { const k = (ev: KeyboardEvent) => { wake(); if (ev.key === 'ArrowRight') next(); if (ev.key === 'ArrowLeft') prev(); if (ev.key === ' ') toggle(); if (ev.key === 'Escape') close(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  const fail = () => { if (retry.current < 2) { retry.current++; pending.current = now; setTimeout(() => audio.current?.load(), 600); } else setBad(true); };
  // Only offer the rendered film when it is in the visitor's language; otherwise this player already is the film in their language.
  const fl = s.films?.[lang] ? lang : undefined;
  if (film && fl) return <VideoStage films={{ title: tx.story(s).text, file: s.films[fl]!.file, subtitles: s.films[fl]!.subtitles, lang: fl }} onClose={() => setFilm(false)} />;
  const vis = sceneVisual(s, e, n); const heading = tx.heading(scene), title = tx.story(s); const tl = v?.lang ?? heading.lang; const text = tx.narrationIn(scene, tl);
  const inScene = pending.current ?? now;
  const sceneDur = v?.duration ?? 0; const ns = s.scenes.length; const fs = document.fullscreenEnabled;
  return <div className={`story ${ui || !playing || ended ? 'ui' : ''} ${playing && !ended ? 'playing' : ''}`} onPointerMove={wake} onPointerDown={wake}>
    <div className="story-stage" onClick={() => playing ? (ui ? setPlaying(false) : wake()) : toggle()}>{s.scenes.map((sc, i) => { if (Math.abs(i - n) > 1) return null; const x = sceneVisual(s, e, i); return <div key={sc.n} className={`scene ${i === n ? 'on' : ''}`}>{x.photo ? <Shot p={x.photo} move={(i + hash(s.id)) % 6} dur={voices[i]?.duration ?? 8} playing={i === n && playing} /> : <img src={url(x.image)} alt="" className="scene-recon" />}</div>; })}</div>
    <div className="story-shade" />
    {n === 0 && !ended && <div className="story-card" aria-hidden="true" key={lang}><Tx txt={tx.title(e)} as="span" className="kicker" /><Tx txt={title} as="h2" /></div>}
    <header className="story-head"><Btn icon="back" kind="glass" onClick={close}>{t('back')}</Btn>
      <div className="story-title"><Tx txt={title} as="span" className="kicker" /><Tx key={`${n}${heading.lang}`} txt={heading} as="h1" />
        <div className="story-scenes">{s.scenes.map((sc, i) => <button key={sc.n} className={i < n || ended ? 'done' : i === n ? 'on' : ''} onClick={() => { to(i); setPlaying(true); }} aria-label={`${t('scene')} ${i + 1}`} aria-current={i === n ? 'step' : undefined}><i style={i === n && !ended ? { width: `${sceneDur ? Math.min(100, inScene / sceneDur * 100) : 0}%` } : undefined} /></button>)}<span className="story-n">{t('scene')} {n + 1} / {ns}</span></div></div>
      <LangSwitch /></header>
    <div className="story-prov">{vis.photo ? <><Tx txt={tx.or(vis.photo.caption, vis.photo.captionNe)} className="story-cap" /><Credit p={vis.photo} animated={!reduced && quality() !== 'low'} /></> : <span>{t('reconstruction')}</span>}{allowedBed(s.bed) && <span className="credit">{t('bedSynthetic')}</span>}</div>
    {v?.voice && <div className="story-who"><span className="medal medal-xl"><Narrator who={v.voice} getTime={() => audio.current?.currentTime ?? 0} visemes={timing?.visemes ?? null} speaking={playing && !ended} /></span><span><b>{rec ? (v as any).speaker ?? t('recordedVoice') : figures ? t('char_' + v.voice) : t('syntheticVoice')}</b>{(rec || figures) && <small>{rec ? t('recordedVoice') : t('syntheticVoice')}</small>}<LangNote txt={{ lang: v.lang, status: v.lang === 'en' ? 'source' : v.lang === 'new' ? 'sourced-unverified' : 'draft' }} /></span></div>}
    {captions && !ended && !bad && <div className="story-sub">{timing ? <Subtitle timing={timing} now={now} lang={tl} /> : !playing && <p className="subtitle" lang={htmlLang(tl)}>{text}</p>}</div>}
    {bad && <div className="story-end"><h2>{t('mediaError')}</h2><p lang={htmlLang(tl)}>{text}</p><div className="row"><Btn icon="replay" kind="glass big" onClick={() => { retry.current = 0; setBad(false); audio.current?.load(); }}>{t('tryAgain')}</Btn><Btn icon="next" kind="primary big" onClick={next}>{t('next')}</Btn></div></div>}
    {ended && <div className="story-end"><Tx txt={title} as="h2" /><div className="row"><Btn icon="replay" kind="primary big" onClick={toggle}>{t('replay')}</Btn><Btn icon="info" kind="glass big" onClick={close}>{t('readMore')}</Btn>{e.quiz.length > 0 && <Btn icon="quiz" kind="glass big" to={`quiz/${e.id}`}>{t('takeQuiz')}</Btn>}</div><small className="story-count"><i style={{ ['--p' as string]: left / RETURN }} />{t('returning')} {left}</small></div>}
    {v && <audio ref={audio} src={url(v.audio)} preload="auto" onLoadedMetadata={start} onEnded={() => setTimeout(next, 700)} onError={fail} />}
    <div className="story-bar media-bar">
      <Btn icon="prev" kind="glass" onClick={prev} aria-label={t('previous')} /><Btn icon={ended ? 'replay' : playing ? 'pause' : 'play'} kind="primary big" onClick={toggle} aria-label={t(playing ? 'pause' : 'play')} /><Btn icon="next" kind="glass" onClick={next} aria-label={t('next')} />
      <span className="bar-sep" /><span className="bar-line" dir="ltr"><span className="time">{mmss(starts[n] + inScene)}</span><Seek now={starts[n] + inScene} total={total} onSeek={seek} marks={starts.slice(1)} /><span className="time">{mmss(total)}</span></span><span className="bar-sep" />
      <Btn icon="speed" kind="glass" onClick={() => setSp((sp + 1) % SPEEDS.length)} aria-label={t('speed')}>{SPEEDS[sp]}×</Btn><Btn icon="cc" kind={`glass ${captions ? 'on' : ''}`} onClick={() => set({ captions: !captions })} aria-pressed={captions}>{t('captions')}</Btn>
      {fl && <Btn icon="film" kind="glass" onClick={() => { audio.current?.pause(); stopBed(); setFilm(true); }}>{t('storyFilm')}</Btn>}<VolumeControl />
      {fs && <Btn icon={full ? 'shrink' : 'expand'} kind="glass" onClick={() => full ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})} aria-label={t('fullscreen')} />}</div>
  </div>;
}
export { Icon };
