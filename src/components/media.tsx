import { useEffect, useRef, useState, ReactNode } from 'react';
import type { Photo, Voice, Lang, Recording, VideoClip } from '../types';
import { language } from '../i18n/packs';
import { url, useT, useLang, langName, htmlLang, type Txt } from '../data';

export { Icon } from '../ui/icons';
import { Icon } from '../ui/icons';
import { getConfig, getSettings, useSettings } from '../core/store';

// ---------------------------------------------------------------- quality profile
// high and balanced: a slow pan and zoom of the whole picture · low: static images, no motion.
export type Quality = 'high' | 'balanced' | 'low';
export function quality(): Quality {
  if (getSettings().reduced) return 'low';
  const q = new URLSearchParams(location.search).get('quality') ?? localStorage.getItem('kiosk.quality') ?? getConfig().quality;
  if (q === 'high' || q === 'balanced' || q === 'low') return q;
  const cores = navigator.hardwareConcurrency ?? 4; const mem = (navigator as any).deviceMemory ?? 4;
  return cores >= 6 && mem >= 4 ? 'high' : 'balanced';
}

// ---------------------------------------------------------------- language note
/** Says which language the visitor is actually reading and how reliable it is. Shown whenever that differs
 *  from what they selected, or when the text is a draft / unverified. */
export function LangNote({ txt, always = false }: { txt: Pick<Txt, 'lang' | 'status'>; always?: boolean }) {
  const { lang } = useLang(); const t = useT();
  if (!always && txt.lang === lang && (txt.status === 'source' || txt.status === 'reviewed')) return null;
  const s = txt.status === 'draft' ? t('statusDraft') : txt.status === 'sourced-unverified' ? t('statusUnverified') : null;
  return <span className={`langnote ln-${txt.status}`}>{langName(txt.lang)}{txt.lang !== lang && <> · {t(lang === 'new' ? 'statusFallback' : lang === 'ne' ? 'statusFallbackNe' : 'filmLangNote')}</>}{s && <> · {s}</>}</span>;
}
export function Tx({ txt, as: As = 'span', className }: { txt: Txt; as?: any; className?: string }) {
  return <As lang={htmlLang(txt.lang)} dir={language(txt.lang).dir} className={className}>{txt.text}</As>;
}

// ---------------------------------------------------------------- photographs
export function Picture({ p, className, sizes = '100vw', eager = false, alt }: { p: Photo; className?: string; sizes?: string; eager?: boolean; alt?: string }) {
  // If a WebP derivative is missing on the server, a <picture> would show a broken image (no automatic fallback),
  // so an error drops the <source> and the browser loads the JPEG.
  const [noWebp, setNoWebp] = useState(false);
  const img = <img onError={() => !noWebp && p.webp && setNoWebp(true)} className={className} src={url(p.large)} srcSet={`${url(p.small)} 800w, ${url(p.large)} 1600w, ${url(p.master)} 1920w`} sizes={sizes}
    alt={alt ?? p.caption} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />;
  // WebP (same pixels, smaller files) where generated; the JPEG <img> stays the fallback and carries class/alt.
  // display:contents keeps <picture> out of layout so existing CSS on the <img> applies unchanged.
  if (!p.webp || noWebp) return img;
  return <picture style={{ display: 'contents' }}><source type="image/webp" srcSet={`${url(p.webp.small)} 800w, ${url(p.webp.large)} 1600w, ${url(p.webp.master)} 1920w`} sizes={sizes} />{img}</picture>;
}
export function Credit({ p, animated = false }: { p: Photo; animated?: boolean }) {
  const t = useT();
  if (p.kind === 'object') return <span className="credit"><Icon name="frame" size={14} /> {t('museumObject')} · {p.source} · {p.licence}</span>;
  if (p.kind === 'artwork') return <span className="credit"><Icon name="frame" size={14} /> {t('artworkReproduction')} · {p.creator ?? t('unknownArtist')} · {p.licence}</span>;
  return <span className="credit"><Icon name="camera" size={14} /> {p.creator ?? t('unknownCreator')} · {p.licence}</span>;
}

// ---------------------------------------------------------------- living photograph
/** A photograph with a slow, gentle camera move: the whole picture is zoomed and panned as one, so nothing in it
 *  is bent, layered or smeared (the earlier depth-map parallax warped faces and edges). Still on low quality and
 *  with reduced motion (CSS). */
export function LivingPhoto({ p, playing = true, seed = 0, className = '', children }: { p: Photo; playing?: boolean; seed?: number; className?: string; children?: ReactNode }) {
  const q = quality();
  return (
    <div className={`living ${className} ${q !== 'low' && playing ? 'kenburns' : ''} kb${seed % 3}`}>
      <Picture p={p} eager />
      {children}
    </div>
  );
}
export const isAnimated = (p: Photo) => quality() !== 'low' && !!p;

// ---------------------------------------------------------------- narration with measured word timing
export interface Timing { words: [string, number, number][]; visemes: [number, string][]; duration: number }
const timingCache = new Map<string, Promise<Timing | null>>();
export const loadTiming = (u: string | null) => {
  if (!u) return Promise.resolve(null);
  if (!timingCache.has(u)) timingCache.set(u, fetch(url(u)).then(r => r.json()).catch(() => null));
  return timingCache.get(u)!;
};
/** Words grouped into subtitle lines (same rule as the VTT generator). */
const TIGHT = /[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff]/; // scripts written without spaces between words
export function lines(words: Timing['words'], maxChars = TIGHT.test(words[0]?.[0] ?? '') ? 24 : 42): { start: number; end: number; words: Timing['words'] }[] {
  const out: { start: number; end: number; words: Timing['words'] }[] = []; let cur: Timing['words'] = [];
  const flush = () => { if (cur.length) out.push({ start: cur[0][1], end: cur[cur.length - 1][2], words: cur }); cur = []; };
  for (const w of words) {
    const len = cur.map(x => x[0]).join(' ').length + w[0].length + 1;
    if (cur.length && (len > maxChars || w[2] - cur[0][1] > 6)) flush();
    cur.push(w); if (/[।॥.?!。？！؟]["”’」』»]?$/.test(w[0])) flush();
  }
  flush(); return out;
}
export function Subtitle({ timing, now, lang }: { timing: Timing | null; now: number; lang: Lang }) {
  if (!timing) return null;
  const ls = lines(timing.words); const i = ls.findIndex((l, k) => now >= l.start - 0.05 && now < (ls[k + 1]?.start ?? l.end + 0.6));
  if (i < 0) return <p className="subtitle" />;
  return <p className="subtitle" lang={htmlLang(lang)}>{ls[i].words.map(([w, s], k) => <span key={k} className={now >= s ? 'said' : ''}>{w}{TIGHT.test(w) ? '' : ' '}</span>)}</p>;
}

export function useAudioClock(audio: React.RefObject<HTMLAudioElement>) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let raf = 0; const tick = () => { const a = audio.current; if (a) setNow(a.currentTime); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  return now;
}

/** Compact narration player for topic pages. */
export function Narration({ v, lang }: { v: (Voice & { lang: Lang }) | null; lang: Lang }) {
  const t = useT(); const audio = useRef<HTMLAudioElement>(null); const [playing, setPlaying] = useState(false);
  const [timing, setTiming] = useState<Timing | null>(null); const now = useAudioClock(audio);
  useEffect(() => { setTiming(null); loadTiming(v?.timing ?? null).then(setTiming); return () => audio.current?.pause(); }, [v?.audio]);
  if (!v) return null;
  const toggle = () => { const a = audio.current!; a.paused ? a.play() : a.pause(); };
  return (
    <div className="narration">
      <audio ref={audio} src={url(v.audio)} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <button className="btn btn-listen" onClick={toggle} aria-pressed={playing}>
        <Icon name={playing ? 'pause' : 'play'} />{playing ? t('pause') : t('listen')}
        <span className="dur">{Math.floor(v.duration / 60)}:{String(Math.round(v.duration % 60)).padStart(2, '0')}</span>
      </button>
      <div className="narr-meta">
        <span className="langnote">{langName(v.lang)}{v.lang !== lang && <> · {t(lang === 'new' ? 'statusFallback' : 'filmLangNote')}</>}</span>
        <span className="langnote ln-synthetic">{t('syntheticVoice')}</span>
      </div>
      <div className="progress"><div style={{ width: `${Math.min(100, (now / v.duration) * 100)}%` }} /></div>
      {(playing || now > 0) && <Subtitle timing={timing} now={now} lang={v.lang} />}
    </div>
  );
}

// ---------------------------------------------------------------- authentic field recordings (licensed, documented)
export function Recordings({ list }: { list: Recording[] }) {
  const t = useT();
  if (!list?.length) return null;
  return <section className="recordings"><h3>{t('fieldRecordings')}</h3>{list.map(r => <RecordingRow key={r.id} r={r} />)}</section>;
}
function RecordingRow({ r }: { r: Recording }) {
  const t = useT(); const audio = useRef<HTMLAudioElement>(null); const [playing, setPlaying] = useState(false); const now = useAudioClock(audio);
  useEffect(() => () => audio.current?.pause(), []);
  const toggle = () => { const a = audio.current!; a.paused ? a.play() : a.pause(); };
  return (
    <div className="recording">
      <audio ref={audio} src={url(r.file)} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <button className="btn btn-listen" onClick={toggle} aria-pressed={playing}>
        <Icon name={playing ? 'pause' : 'play'} />{r.title}
        <span className="dur">{Math.floor(r.duration / 60)}:{String(Math.round(r.duration % 60)).padStart(2, '0')}</span>
      </button>
      <div className="progress"><div style={{ width: `${Math.min(100, (now / r.duration) * 100)}%` }} /></div>
      <p className="recording-desc" lang="en">{r.description}</p>
      <div className="narr-meta"><span className="langnote ln-authentic">{t('authenticRecording')}</span></div>
      <span className="credit">{r.place}{r.recorded && <> · {r.recorded.slice(0, 4)}</>} · {r.recordist} · {r.licence.replace(/ \(.*$/, '')} · {r.source.split(' — ')[0]}</span>
    </div>
  );
}

// ---------------------------------------------------------------- authentic video footage (licensed, unedited)
export function Videos({ list }: { list: VideoClip[] }) {
  const t = useT();
  if (!list?.length) return null;
  return <section className="videos"><h3>{t('authenticFootage')}</h3>{list.map(v => (
    <figure key={v.id} className="video-clip">
      <video src={url(v.file)} poster={url(v.poster)} controls playsInline preload="none" style={{ aspectRatio: `${v.width} / ${v.height}` }} />
      <figcaption><span lang="en">{v.description}</span>
        <div className="narr-meta"><span className="langnote ln-authentic">{t('authenticVideo')}</span></div>
        <span className="credit">{v.place}{v.recorded && <> · {v.recorded.slice(0, 4)}</>} · {v.creator} · {v.licence} · {v.source}</span></figcaption>
    </figure>))}</section>;
}
