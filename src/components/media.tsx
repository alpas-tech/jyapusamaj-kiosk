import { useEffect, useRef, useState, ReactNode } from 'react';
import type { Photo, Voice, Lang, Recording, VideoClip } from '../types';
import { url, useT, useLang, LANG_NAME, HTML_LANG, type Txt } from '../data';

// ---------------------------------------------------------------- icons (no emoji / glyph fonts)
const PATHS: Record<string, string> = {
  play: 'M8 5v14l11-7z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z', close: 'M6 6l12 12M18 6L6 18', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
  replay: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4', cc: 'M4 6h16v12H4zM10 10.5a2 2 0 1 0 0 3M16 10.5a2 2 0 1 0 0 3', story: 'M4 5h16v14H4zM10 9l5 3-5 3z',
  quiz: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.5', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  info: 'M12 8v.5M12 11v6', search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4', camera: 'M4 8h4l2-2h4l2 2h4v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', frame: 'M3 4h18v16H3zM6 7h12v10H6zM6 17l4-5 3 3 2-2 3 4',
  back: 'M19 12H5M11 18l-6-6 6-6', volume: 'M5 10v4h3l4 4V6L8 10zM16 9a4 4 0 0 1 0 6',
};
export function Icon({ name, size = 22 }: { name: keyof typeof PATHS | string; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden fill={['play', 'pause'].includes(name) ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth={['play', 'pause'].includes(name) ? 0 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name] ?? PATHS.info} /></svg>;
}

// ---------------------------------------------------------------- quality profile
// high: WebGL depth parallax + 1080p film · balanced: CSS Ken Burns · low: static images, no motion.
export type Quality = 'high' | 'balanced' | 'low';
export function quality(): Quality {
  const q = new URLSearchParams(location.search).get('quality') ?? localStorage.getItem('kiosk.quality');
  if (q === 'high' || q === 'balanced' || q === 'low') return q;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
  const cores = navigator.hardwareConcurrency ?? 4; const mem = (navigator as any).deviceMemory ?? 4;
  return cores >= 6 && mem >= 4 ? 'high' : 'balanced';
}

// ---------------------------------------------------------------- language note
/** Says which language the visitor is actually reading and how reliable it is. Shown whenever that differs
 *  from what they selected, or when the text is a draft / unverified. */
export function LangNote({ txt, always = false }: { txt: Pick<Txt, 'lang' | 'status'>; always?: boolean }) {
  const { lang } = useLang(); const t = useT();
  if (!always && txt.lang === lang && txt.status === 'source') return null;
  const s = txt.status === 'draft' ? t('statusDraft') : txt.status === 'sourced-unverified' ? t('statusUnverified') : null;
  return <span className={`langnote ln-${txt.status}`}>{LANG_NAME[txt.lang]}{txt.lang !== lang && <> · {t(lang === 'ne' ? 'statusFallbackNe' : 'statusFallback')}</>}{s && <> · {s}</>}</span>;
}
export function Tx({ txt, as: As = 'span', className }: { txt: Txt; as?: any; className?: string }) {
  return <As lang={HTML_LANG[txt.lang]} className={className}>{txt.text}</As>;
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
  return <span className="credit"><Icon name="camera" size={14} /> {p.creator ?? t('unknownCreator')} · {p.licence}{animated && <> · {t('animatedPhoto')}</>}</span>;
}

// ---------------------------------------------------------------- living photograph (depth parallax)
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;varying vec2 v;uniform sampler2D img;uniform sampler2D dep;uniform vec2 cam;uniform vec2 sc;uniform float zoom;uniform float fade;
void main(){vec2 uv=(v-.5)*sc/zoom+.5;float d=texture2D(dep,uv).r;vec2 o=cam*(d-.5);vec4 c=texture2D(img,clamp(uv+o,0.002,.998));gl_FragColor=vec4(c.rgb*fade,1.);}`;

function loadImg(src: string) { return new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }

/** A photograph gently animated by its depth map. Falls back to a slow CSS push-in (balanced) or a still (low). */
export function LivingPhoto({ p, playing = true, seed = 0, className = '', children }: { p: Photo; playing?: boolean; seed?: number; className?: string; children?: ReactNode }) {
  const q = quality(); const canvas = useRef<HTMLCanvasElement>(null); const [gl, setGl] = useState<'pending' | 'on' | 'off'>(q === 'high' && p.depth ? 'pending' : 'off');
  const play = useRef(playing); play.current = playing;
  useEffect(() => {
    if (gl === 'off' || !p.depth) return;
    const c = canvas.current!; const g = c.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!g) { setGl('off'); return; }
    let raf = 0, alive = true, t0 = performance.now(), paused = 0, last = t0;
    const sh = (type: number, src: string) => { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); return s; };
    const pr = g.createProgram()!; g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) { setGl('off'); return; }
    g.useProgram(pr);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const tex = (unit: number, im: HTMLImageElement) => { const tx = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, tx);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); };
    Promise.all([loadImg(url(p.large)), loadImg(url(p.depth!))]).then(([im, dm]) => {
      if (!alive) return;
      tex(0, im); tex(1, dm);
      g.uniform1i(g.getUniformLocation(pr, 'img'), 0); g.uniform1i(g.getUniformLocation(pr, 'dep'), 1);
      const uCam = g.getUniformLocation(pr, 'cam'), uSc = g.getUniformLocation(pr, 'sc'), uZ = g.getUniformLocation(pr, 'zoom'), uF = g.getUniformLocation(pr, 'fade');
      setGl('on');
      const frame = (now: number) => {
        if (!alive) return;
        const dpr = Math.min(devicePixelRatio, 1.5); const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; g.viewport(0, 0, w, h); }
        if (!play.current) paused += now - last; last = now;
        const t = (now - t0 - paused) / 1000 + seed * 7;
        const ca = w / h, ia = im.width / im.height;
        g.uniform2f(uSc, ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
        g.uniform1f(uZ, 1.07 + 0.03 * Math.sin(t * 0.05));
        g.uniform2f(uCam, 0.028 * Math.sin(t * 0.11 + seed), 0.012 * Math.sin(t * 0.07 + seed * 2));
        g.uniform1f(uF, Math.min(1, (now - t0) / 900));
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }).catch(() => setGl('off'));
    return () => { alive = false; cancelAnimationFrame(raf); g.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, [p.id, gl === 'off']);
  return (
    <div className={`living ${className} ${q === 'balanced' && gl === 'off' && playing ? 'kenburns' : ''} kb${seed % 3}`}>
      {gl !== 'on' && <Picture p={p} eager />}
      {gl !== 'off' && <canvas ref={canvas} className={gl === 'on' ? 'on' : ''} aria-label={p.caption} role="img" />}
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
export function lines(words: Timing['words'], maxChars = 42): { start: number; end: number; words: Timing['words'] }[] {
  const out: { start: number; end: number; words: Timing['words'] }[] = []; let cur: Timing['words'] = [];
  const flush = () => { if (cur.length) out.push({ start: cur[0][1], end: cur[cur.length - 1][2], words: cur }); cur = []; };
  for (const w of words) {
    const len = cur.map(x => x[0]).join(' ').length + w[0].length + 1;
    if (cur.length && (len > maxChars || w[2] - cur[0][1] > 6)) flush();
    cur.push(w); if (/[।॥.?!]["”’]?$/.test(w[0])) flush();
  }
  flush(); return out;
}
export function Subtitle({ timing, now, lang }: { timing: Timing | null; now: number; lang: Lang }) {
  if (!timing) return null;
  const ls = lines(timing.words); const i = ls.findIndex((l, k) => now >= l.start - 0.05 && now < (ls[k + 1]?.start ?? l.end + 0.6));
  if (i < 0) return <p className="subtitle" />;
  return <p className="subtitle" lang={HTML_LANG[lang]}>{ls[i].words.map(([w, s], k) => <span key={k} className={now >= s ? 'said' : ''}>{w} </span>)}</p>;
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
        <span className="langnote">{LANG_NAME[v.lang]}{v.lang !== lang && <> · {t('statusFallback')}</>}</span>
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
