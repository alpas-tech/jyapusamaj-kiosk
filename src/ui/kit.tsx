// Shared kiosk components. Every screen is built from these; screens differ in composition, not in controls.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import type { Entity, Photo, Lang } from '../types';
import { url, useData, useT, useText, useLang, htmlLang, langName } from '../data';
import { Icon } from './icons';
import { LivingPhoto, Picture, Credit, Tx, LangNote, Subtitle, loadTiming, useAudioClock, type Timing } from '../components/media';
import { Narrator } from '../components/Narrator';
import { href } from '../router';
import { useSettings, useConfig } from '../core/store';
import scenes from '../../content/experience/scenes.json';

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function Btn({ icon, children, to, kind = '', ...r }: { icon?: string; children?: ReactNode; to?: string; kind?: string } & Record<string, any>) {
  const c = `btn ${kind} ${children ? '' : 'btn-icon'} ${r.className ?? ''}`; const inner = <>{icon && <Icon name={icon} />}{children && <span>{children}</span>}</>;
  return to !== undefined ? <a {...r} className={c} href={href(to)}>{inner}</a> : <button type="button" {...r} className={c}>{inner}</button>;
}

// ---- photographs ------------------------------------------------------------------------------------------
/** 'topic:photo' reference from content/experience/scenes.json → topic + photograph */
export function useScene() {
  const { byId } = useData();
  return useCallback((ref: string): { e: Entity; p: Photo } | null => {
    const [t, id] = ref.split(':'); const e = byId.get(t); if (!e) return null;
    const p = [e.photos.hero, ...e.photos.gallery, ...e.photos.scenes].find(x => x?.id === id) ?? e.photos.hero; return p ? { e, p } : null;
  }, [byId]);
}
export function Backdrop({ name, dim = '', still = true }: { name: keyof typeof scenes.bg; dim?: string; still?: boolean }) {
  const sc = useScene()(scenes.bg[name]); if (!sc) return null;
  return <div className={`backdrop ${dim}`}>{still ? <Picture p={sc.p} eager /> : <LivingPhoto p={sc.p} seed={1} playing />}<div className="backdrop-shade" /><Credit p={sc.p} /></div>;
}
/** The best picture of a topic, or its reconstruction, always labelled as such. */
export function Cover({ e, sizes = '40vw', eager = false, label = true }: { e: Entity; sizes?: string; eager?: boolean; label?: boolean }) {
  const t = useT(); const p = e.photos.hero;
  return p ? <Picture p={p} sizes={sizes} eager={eager} /> : <><img className="recon-art" src={url(e.illustration)} alt={e.visual.caption} loading={eager ? 'eager' : 'lazy'} draggable={false} />{label && <em className="recon-tag">{t('reconstructionShort')}</em>}</>;
}
export function TopicTile({ e, className = '', style, to, meta }: { e: Entity; className?: string; style?: CSSProperties; to?: string; meta?: ReactNode }) {
  const tx = useText();
  return <a className={`tile ${className}`} style={style} href={href(to ?? `topic/${e.id}`)}><Cover e={e} /><span className="tile-t"><Tx txt={tx.title(e)} as="b" />{meta && <small>{meta}</small>}</span></a>;
}

/** Right-to-left pages scroll towards negative offsets. */
const sign = () => document.documentElement.dir === 'rtl' ? -1 : 1;
// ---- paging instead of scrolling ----------------------------------------------------------------------------
/** Flows its children into screen-sized pages (CSS columns) so long text is read like a book, not a web page. */
export function Paged({ children, id, className = '' }: { children: ReactNode; id: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null); const [n, setN] = useState(1); const [i, setI] = useState(0); const t = useT(); const x0 = useRef<number | null>(null);
  // Columns flow in the direction of their container. When every text inside runs the other way from the screen (English shown
  // in an Arabic layout, say), the pages follow the text, so the reader starts at the right page.
  const [dir, setDir] = useState<string | undefined>(); const sg = () => dir ? (dir === 'rtl' ? -1 : 1) : sign();
  useLayoutEffect(() => { const b = box.current; if (!b) return; const ds = [...b.querySelectorAll('[dir]')].map(x => x.getAttribute('dir')); const doc = document.documentElement.dir || 'ltr';
    const own = ds.length && ds.every(d => d === ds[0]) && ds[0] !== doc ? ds[0]! : undefined; if (own !== dir) setDir(own); });
  const gap = () => parseFloat(getComputedStyle(box.current!).columnGap) || 0;
  const measure = useCallback(() => { const b = box.current; if (!b) return; const c = Math.max(1, Math.round((b.scrollWidth + gap()) / (b.clientWidth + gap()))); setN(c); setI(v => Math.min(v, c - 1)); }, []);
  useLayoutEffect(() => { setI(0); measure(); const ro = new ResizeObserver(measure); ro.observe(box.current!); document.fonts?.ready.then(measure); return () => ro.disconnect(); }, [id, measure]);
  useLayoutEffect(measure);
  useEffect(() => { const b = box.current; if (b) b.scrollTo({ left: sg() * i * (b.clientWidth + gap()), behavior: i === 0 && Math.abs(b.scrollLeft) < 2 ? 'auto' : 'smooth' }); }, [i, n, dir]);
  const go = (d: number) => setI(v => Math.max(0, Math.min(n - 1, v + d)));
  return <div className={`paged ${className}`}>
    <div className="paged-box" dir={dir} ref={box} onPointerDown={e => { x0.current = e.clientX; }} onPointerUp={e => { if (x0.current !== null && Math.abs(e.clientX - x0.current) > 60) go((e.clientX < x0.current ? 1 : -1) * sg()); x0.current = null; }}>{children}</div>
    {n > 1 && <div className="pager"><Btn icon="prev" kind="quiet" disabled={i === 0} onClick={() => go(-1)} aria-label={t('previous')} /><span className="pager-n" dir="ltr">{i + 1} / {n}</span><Btn icon="next" kind="quiet" disabled={i >= n - 1} onClick={() => go(1)} aria-label={t('next')} /></div>}
  </div>;
}
/** Horizontal gallery strip with large step buttons; also swipes natively. */
export function Rail({ children, className = '', resetKey }: { children: ReactNode; className?: string; resetKey?: string }) {
  const el = useRef<HTMLDivElement>(null); const t = useT(); const [st, setSt] = useState({ a: true, b: true, f: 0, w: 1 });
  const upd = () => { const e = el.current; if (!e) return; const max = e.scrollWidth - e.clientWidth; const x = Math.abs(e.scrollLeft); setSt({ a: x < 4, b: x > max - 4, f: max > 4 ? x / e.scrollWidth : 0, w: e.clientWidth / e.scrollWidth }); };
  useEffect(() => { el.current?.scrollTo({ left: 0 }); upd(); const ro = new ResizeObserver(upd); ro.observe(el.current!); const id = setTimeout(upd, 400); return () => { ro.disconnect(); clearTimeout(id); }; }, [resetKey]);
  const step = (d: number) => el.current?.scrollBy({ left: sign() * d * el.current.clientWidth * .82, behavior: 'smooth' });
  return <div className={`rail ${className}`}><div className="rail-box" ref={el} onScroll={upd}>{children}</div>
    {!(st.a && st.b) && <div className="rail-nav"><Btn icon="prev" kind="quiet" disabled={st.a} onClick={() => step(-1)} aria-label={t('previous')} /><div className="rail-bar"><i style={{ left: `${st.f * 100}%`, width: `${st.w * 100}%` }} /></div><Btn icon="next" kind="quiet" disabled={st.b} onClick={() => step(1)} aria-label={t('next')} /></div>}</div>;
}
/** Fixed-size pages of items. */
/** Pages of a list laid out in `cols` columns. Larger text gets fewer rows per page instead of smaller rows. */
export function usePages<T>(list: T[], full: number, key = '', cols = 1) {
  const { textScale } = useSettings(); const rows = full / cols; const per = rows <= 1 ? full : cols * (textScale >= 1.3 ? Math.floor(rows * .75) : textScale > 1 ? Math.ceil(rows * .8) : rows);
  const [i, setI] = useState(0); const n = Math.max(1, Math.ceil(list.length / per)); useEffect(() => setI(0), [key, per]);
  const c = Math.min(i, n - 1); const t = useT();
  const nav = n > 1 ? <div className="pager"><Btn icon="prev" kind="quiet" disabled={c === 0} onClick={() => setI(c - 1)} aria-label={t('previous')} /><span className="pager-n" dir="ltr">{c + 1} / {n}</span><Btn icon="next" kind="quiet" disabled={c >= n - 1} onClick={() => setI(c + 1)} aria-label={t('next')} /></div> : null;
  return { page: list.slice(c * per, c * per + per), nav, i: c, n, set: setI, offset: c * per };
}
export function Chips<T extends string>({ items, on, set }: { items: { id: T | null; label: ReactNode }[]; on: T | null; set: (v: T | null) => void }) {
  return <Rail className="chips-rail"><div className="chips">{items.map(c => <button key={c.id ?? '-'} aria-pressed={on === c.id} className={on === c.id ? 'on' : ''} onClick={() => set(c.id)}>{c.label}</button>)}</div></Rail>;
}
export function Sheet({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const t = useT(); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return <div className="sheet-wrap" onClick={e => e.target === e.currentTarget && onClose()}><div className={`sheet ${className}`} role="dialog" aria-modal aria-label={title} tabIndex={-1} ref={ref}>
    <header><h2>{title}</h2><Btn icon="close" kind="quiet" onClick={onClose} aria-label={t('close')} /></header>{children}</div></div>;
}
export const ScreenHead = ({ title, lede, children }: { title: ReactNode; lede?: ReactNode; children?: ReactNode }) => <header className="screen-head"><div><h1>{title}</h1>{lede && <p>{lede}</p>}</div>{children}</header>;

// ---- narration with the lip-synced narrator --------------------------------------------------------------------
export function Listen({ v, big = false }: { v: { audio: string; timing: string | null; duration: number; voice: string | null; lang: Lang; label?: string; speaker?: string | null } | null; big?: boolean }) {
  const t = useT(); const figures = useConfig().media.characters; const { lang } = useLang(); const { captions } = useSettings(); const audio = useRef<HTMLAudioElement>(null); const now = useAudioClock(audio);
  const [on, setOn] = useState(false); const [timing, setTiming] = useState<Timing | null>(null); const [bad, setBad] = useState(false);
  useEffect(() => { setTiming(null); setBad(false); setOn(false); loadTiming(v?.timing ?? null).then(setTiming); return () => audio.current?.pause(); }, [v?.audio]);
  if (!v) return null;
  const toggle = () => { const a = audio.current!; a.paused ? a.play().catch(() => setBad(true)) : a.pause(); };
  return <div className={`listen ${on ? 'on' : ''} ${big ? 'listen-big' : ''}`}>
    <audio ref={audio} src={url(v.audio)} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} onError={() => setBad(true)} />
    <button className="listen-b" onClick={toggle} aria-pressed={on} disabled={bad}>
      <span className="medal">{v.voice ? <Narrator who={v.voice} getTime={() => audio.current?.currentTime ?? 0} visemes={timing?.visemes ?? null} speaking={on} /> : <Icon name="listen" />}</span>
      <span className="listen-t"><b><Icon name={on ? 'pause' : 'play'} />{bad ? t('mediaError') : on ? t('pause') : t('listen')} <i>{mmss(on || now ? now : v.duration)}</i></b>
        <small>{v.label === 'recorded-voice' ? <>{v.speaker && <>{v.speaker} · </>}{t('recordedVoice')}</> : <>{figures && v.voice && <>{t('char_' + v.voice)} · </>}{t('syntheticVoice')}</>}{v.lang !== lang && <> · {langName(v.lang)}</>}</small></span>
      <span className="bar"><i style={{ width: `${Math.min(100, now / v.duration * 100)}%` }} /></span>
    </button>
    {on && captions && <div className="listen-sub"><Subtitle timing={timing} now={now} lang={v.lang} /></div>}
  </div>;
}
export { Icon, Tx, LangNote, Picture, Credit, LivingPhoto, htmlLang };
export const useOnce = <T,>(f: () => T) => useMemo(f, []);

/** A scannable code for a source page. The kiosk stays offline: the visitor's own phone opens the page.
 *  Tapping the tile shows the code large, with the address written out. */
export function ScanCode({ qr, url: link, title, small = false }: { qr?: string | null; url?: string | null; title: string; small?: boolean }) {
  const t = useT(); const [big, setBig] = useState(false);
  if (!qr || !link) return null;
  const host = (() => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch { return link; } })();
  return <><button className={`scan ${small ? 'scan-s' : ''}`} onClick={e => { e.stopPropagation(); setBig(true); }} aria-label={`${t('scanToRead')}: ${title}`}><img src={url(qr)} alt="" draggable={false} />{!small && <span><Icon name="phone" />{t('scanToRead')}</span>}</button>
    {big && <Sheet title={t('scanToRead')} onClose={() => setBig(false)} className="scan-sheet"><div className="scan-big"><img src={url(qr)} alt="" /><div><b lang="en">{title}</b><small lang="en" dir="ltr">{host}</small><p>{t('scanNote')}</p></div></div></Sheet>}</>;
}
