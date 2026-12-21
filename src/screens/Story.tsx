import { useEffect, useRef, useState } from 'react';
import { useData, useT, useText, url, useLang, HTML_LANG, LANG_NAME } from '../data';
import { href } from '../router';
import { LivingPhoto, Credit, quality, LangNote, Tx, Icon, Subtitle, loadTiming, useAudioClock, type Timing } from '../components/media';
import { Narrator } from '../components/Narrator';
import { LangSwitch } from '../App';
import { playBed, duck, stopBed } from '../components/bed';
import type { Photo, Story, Entity } from '../types';

/** Which picture a scene shows: its own matched photograph, else the topic's photographs in turn, else the
 *  labelled reconstruction. Captions always describe what the photograph really shows. */
function sceneVisual(s: Story, e: Entity, n: number): { photo: Photo | null; image: string } {
  const sc = s.scenes[n];
  if (sc.photo) return { photo: sc.photo, image: sc.image };
  const pool = [e.photos.hero, ...e.photos.gallery].filter(Boolean) as Photo[];
  return { photo: pool.length ? pool[n % pool.length] : null, image: sc.image };
}

export function StoryPlayer({ id }: { id: string }) {
  const { storyById, byId } = useData(); const t = useT(); const tx = useText(); const { lang } = useLang();
  const s = storyById.get(id);
  const [n, setN] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [subs, setSubs] = useState(true);
  const [finished, setFinished] = useState(false);
  const [timing, setTiming] = useState<Timing | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const now = useAudioClock(audio);
  const scene = s?.scenes[n];
  const voice = scene ? tx.voice(scene.voice) : null;
  const [filmFailed, setFilmFailed] = useState<string | null>(null); // film URL that failed to load → interactive story instead

  useEffect(() => {
    setTiming(null); loadTiming(voice?.timing ?? null).then(setTiming);
    const a = audio.current; if (!a) return; a.currentTime = 0;
    if (playing) a.play().catch(() => setPlaying(false));
  }, [id, n, voice?.audio]);
  useEffect(() => { const a = audio.current; if (!a) return; if (playing && !finished) a.play().catch(() => setPlaying(false)); else a.pause(); }, [playing]);
  useEffect(() => { playBed(s?.bed?.file ?? null); return () => { stopBed(); }; }, [id]);
  useEffect(() => { duck(playing && !finished); }, [playing, finished]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => { if (ev.key === 'ArrowRight') next(); if (ev.key === 'ArrowLeft') prev(); if (ev.key === ' ') setPlaying(p => !p); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  if (!s || !scene) return <div className="pad"><a href={href('')}>{t('back')}</a></div>;
  // Low-power profile: play the pre-rendered film (hardware H.264 decode) in the best available language.
  const film = (['new', 'ne', 'en'] as const).filter(l => lang === 'en' ? l === 'en' : lang === 'ne' ? l !== 'new' : true).map(l => s.films?.[l] && { ...s.films[l]!, lang: l }).find(Boolean);
  if (quality() === 'low' && film && filmFailed !== film.file) return (
    <div className="story">
      <video className="story-video" src={url(film.file)} autoPlay controls playsInline onEnded={() => setFinished(true)} onError={() => setFilmFailed(film.file)}>
        {film.subtitles && <track kind="subtitles" src={url(film.subtitles)} srcLang={HTML_LANG[film.lang]} label={LANG_NAME[film.lang]} default />}
      </video>
      {film.lang !== lang && <div className="story-film-note"><LangNote txt={{ lang: film.lang, status: film.lang === 'ne' ? 'draft' : 'source' }} /></div>}
      <header className="story-head"><a className="btn ghost light" href={href(`topic/${s.entityId}`)}><Icon name="close" />{t('close')}</a><div className="story-titles" /><LangSwitch /></header>
    </div>
  );
  const e = byId.get(s.entityId)!;
  const next = () => { if (n < s.scenes.length - 1) { setN(n + 1); setFinished(false); } else { setFinished(true); setPlaying(false); } };
  const prev = () => { if (n > 0) { setN(n - 1); setFinished(false); } };
  const vis = sceneVisual(s, e, n);
  const heading = tx.heading(scene); const title = tx.story(s);
  // subtitle text is always the transcript of the audio actually playing
  const textLang = voice?.lang ?? heading.lang;
  const fallbackText = textLang === 'ne' && scene.i18n.ne ? scene.i18n.ne.narration : scene.narration;

  return (
    <div className="story">
      <div className="story-stage">
        {s.scenes.map((sc, i) => {
          if (Math.abs(i - n) > 1) return null;
          const v = sceneVisual(s, e, i);
          return <div key={sc.n} className={`scene ${i === n ? 'on' : ''}`}>
            {v.photo ? <LivingPhoto p={v.photo} seed={i} playing={i === n && playing} />
              : <img src={url(v.image)} alt="" className={`scene-recon ${i === n && playing ? 'kenburns' : ''}`} />}
          </div>;
        })}
      </div>
      <div className="story-shade" />
      <header className="story-head">
        <a className="btn ghost light" href={href(`topic/${e.id}`)}><Icon name="close" />{t('close')}</a>
        <div className="story-titles">
          <Tx txt={title} className="kicker" />
          <Tx key={`${n}-${heading.lang}`} txt={heading} as="h1" className="scene-title" />
        </div>
        <LangSwitch />
      </header>
      <div className="story-provenance">
        {vis.photo ? <><span className="prov-caption">{vis.photo.caption}{vis.photo.location && ` — ${vis.photo.location}`}</span><Credit p={vis.photo} animated /></>
          : <span className="recon light">{t('reconstruction')}</span>}
        {s.bed?.kind === 'original-synthetic-ambient' && <span className="credit">{t('bedSynthetic')}</span>}
      </div>
      {voice?.voice && (
        <div className="story-narrator">
          <div className="narrator-medal"><Narrator who={voice.voice} getTime={() => audio.current?.currentTime ?? 0} visemes={timing?.visemes ?? null} speaking={playing && !finished} /></div>
          <div className="narrator-meta"><span>{t('narratedBy')} {t('char_' + voice.voice)}</span><LangNote txt={{ lang: voice.lang, status: voice.lang === 'en' ? 'source' : voice.lang === 'ne' ? 'draft' : 'sourced-unverified' }} always /><span className="langnote ln-synthetic">{t('syntheticVoice')}</span></div>
        </div>
      )}
      {subs && <div className="story-sub" aria-live="polite">
        {timing ? <Subtitle timing={timing} now={now} lang={textLang} /> : <p className="subtitle" lang={textLang}>{!playing ? fallbackText : ''}</p>}
      </div>}
      {finished && (
        <div className="story-end">
          <Tx txt={title} as="h2" />
          <div className="row">
            <button className="btn primary" onClick={() => { setN(0); setFinished(false); setPlaying(true); }}><Icon name="replay" />{t('replay')}</button>
            <a className="btn light" href={href(`topic/${e.id}`)}>{t('readMore')}: {tx.title(e).text}</a>
            {e.quiz.length > 0 && <a className="btn light" href={href(`quiz/${e.id}`)}><Icon name="quiz" />{t('takeQuiz')}</a>}
          </div>
        </div>
      )}
      {voice && <audio ref={audio} src={url(voice.audio)} preload="auto" onEnded={() => setTimeout(next, 1100)} />}
      <div className="story-controls">
        <button className="btn ghost light" onClick={prev} disabled={n === 0} aria-label={t('previous')}><Icon name="prev" /></button>
        <button className="btn light big" onClick={() => setPlaying(!playing)} aria-label={playing ? t('pause') : t('play')}><Icon name={playing ? 'pause' : 'play'} size={28} /></button>
        <button className="btn ghost light" onClick={next} aria-label={t('next')}><Icon name="next" /></button>
        <div className="dots">{s.scenes.map((sc, i) => <button key={sc.n} className={i === n ? 'on' : i < n ? 'done' : ''} onClick={() => { setN(i); setFinished(false); }} aria-label={`${t('scene')} ${i + 1}`}>
          {i === n && voice && <i style={{ width: `${Math.min(100, (now / voice.duration) * 100)}%` }} />}</button>)}</div>
        <button className={`btn ghost light ${subs ? 'on' : ''}`} onClick={() => setSubs(!subs)} aria-pressed={subs}><Icon name="cc" />{subs ? t('on') : t('off')}</button>
      </div>
    </div>
  );
}
