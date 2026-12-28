// Attract mode: brand reveal, authentic footage, photographs and features in rotation. Everything is local.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useData, useText, url } from '../data';
import { useConfig, gain } from '../core/store';
import { Icon, LivingPhoto, Credit, Tx, useScene } from '../ui/kit';
import { Mark, Wordmark, NewaWord } from '../ui/Logo';
import { playBed, stopBed, allowedBed } from '../components/bed';
import scenes from '../../content/experience/scenes.json';
import type { Entity, Photo, VideoClip } from '../types';
type Item = { kind: 'brand' } | { kind: 'photo'; e: Entity; p: Photo; text: boolean } | { kind: 'video'; v: VideoClip };

export function Attract({ onBegin }: { onBegin: () => void }) {
  const cfg = useConfig(); const { k } = useData(); const sc = useScene(); const tx = useText();
  const items = useMemo<Item[]>(() => {
    const src = cfg.attract.sources; const ph = scenes.attract.map(sc).filter(Boolean) as { e: Entity; p: Photo }[];
    const vids = src.includes('videos') ? [...new Map(k.entities.flatMap(e => e.videos).map(v => [v.id, v])).values()] : [];
    const out: Item[] = [{ kind: 'brand' }];
    ph.forEach((x, i) => { const feature = src.includes('features') && i % 2 === 1; if (feature || src.includes('photos')) out.push({ kind: 'photo', ...x, text: feature }); if (i % 3 === 1 && vids.length) out.push({ kind: 'video', v: vids[(i / 3 | 0) % vids.length] }); if (i === 4) out.push({ kind: 'brand' }); });
    return out;
  }, [k, cfg]);
  const [i, setI] = useState(0); const it = items[i % items.length]; const video = useRef<HTMLVideoElement>(null);
  const secs = it.kind === 'brand' ? 8 : it.kind === 'video' ? 22 : cfg.attract.secondsPerItem;
  useEffect(() => { const id = setTimeout(() => setI(n => n + 1), secs * 1000); return () => clearTimeout(id); }, [i, cfg.attract.secondsPerItem]);
  // The two authentic clips are music videos: they play with their own sound when the operator allows it.
  useEffect(() => { const v = video.current; if (!v) return; v.muted = !cfg.attract.sound; v.volume = Math.min(1, cfg.attract.volume / 100 * (gain() || 1)); v.play().catch(() => { v.muted = true; v.play().catch(() => setI(n => n + 1)); }); }, [i]);
  useEffect(() => { if (cfg.attract.sound && it.kind !== 'video') playBed(allowedBed(k.stories.find(s => s.bed?.mood === 'courtyard')?.bed ?? k.stories[0]?.bed)); else stopBed(); }, [it.kind === 'video', cfg.attract.sound]);
  useEffect(() => { const f = () => onBegin(); addEventListener('keydown', f); return () => { removeEventListener('keydown', f); stopBed(); }; }, []);
  const go = () => { stopBed(); onBegin(); };
  return <button className={`attract at-${it.kind} ${it.kind === 'photo' && it.text ? 'has-text' : ''}`} onClick={go} aria-label="NEWA — touch to begin">
    {it.kind === 'photo' && <div className="at-item" key={i}><LivingPhoto p={it.p} seed={i} playing /></div>}
    {it.kind === 'video' && <div className="at-item" key={i}><video ref={video} data-ambient src={url(it.v.file)} poster={url(it.v.poster)} playsInline preload="auto" onError={() => setI(n => n + 1)} /></div>}
    <div className="at-shade" />
    {it.kind === 'brand' && <div className="at-brand" key={i}><span className="at-halo" aria-hidden /><Mark animate /><Wordmark /><NewaWord /></div>}
    {it.kind === 'photo' && it.text && <div className="at-feature" key={`f${i}`}>{(() => { const ti = tx.title(it.e), su = tx.summary(it.e); return <><Tx txt={ti} as="h2" />{ti.lang !== 'en' && <span className="at-en" lang="en">{it.e.title.en}</span>}<Tx txt={su} as="p" /></>; })()}</div>}
    {it.kind !== 'brand' && <span className="at-corner" key={`c${it.kind}`}><Mark /><Wordmark sub={false} /></span>}
    <span className="at-credit" key={`r${i}`}>{it.kind === 'photo' ? <><Tx txt={tx.or(it.p.caption, it.p.captionNe)} /><Credit p={it.p} animated /></> : it.kind === 'video' ? <span className="credit">{tx.more(it.v.title).text} · {it.v.creator} · {it.v.licence}</span> : <span className="credit">Jyapu Samaj, Lalitpur · ज्यापु समाज, ललितपुर</span>}</span>
    <span className="at-touch"><i><Icon name="hand" /></i><span><b lang="ne">सुरु गर्न छुनुहोस्</b><small lang="en">Touch to begin</small></span></span>
    <span className="at-progress" aria-hidden>{items.map((_, n) => <i key={n} className={n === i % items.length ? 'on' : n < i % items.length ? 'done' : ''} style={n === i % items.length ? { ['--dur' as string]: `${secs}s` } : undefined}>{n === i % items.length && <b key={i} />}</i>)}</span>
  </button>;
}
