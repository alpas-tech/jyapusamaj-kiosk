import { useEffect, useRef, useState } from 'react';
import type { Entity } from '../types';
import { url, useT, useData, useText } from '../data';
import { Picture, Icon } from './media';
import { href } from '../router';

// ---------- Illustration with researched-feature hotspots ----------
export function Illustration({ e, interactive = true, highlight }: { e: Entity; interactive?: boolean; highlight?: number | null }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const active = highlight ?? open;
  return (
    <figure className="illus">
      <div className="illus-frame">
        <img src={url(e.illustration)} alt={e.visual.caption} draggable={false} />
        {interactive && e.hotspots.map((h, i) => (
          <button key={i} className={`hotspot ${active === i ? 'on' : ''}`} style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%` }}
            onClick={() => setOpen(open === i ? null : i)} aria-label={h.label}>
            {i + 1}
            {active === i && <span className="hotspot-tip">{h.label}</span>}
          </button>
        ))}
      </div>
      <figcaption>
        <span>{e.visual.caption}</span>
        <span className="recon">{t('reconstruction')}</span>
        {interactive && e.hotspots.length > 0 && <span className="hint">{t('tapHotspot')}</span>}
      </figcaption>
    </figure>
  );
}

// ---------- Animated process / dressing / construction sequence ----------
export function ProcessSteps({ e }: { e: Entity }) {
  const t = useT();
  const steps = e.process ?? [];
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => { if (!auto) return; const id = setTimeout(() => setI(n => (n + 1) % steps.length), 6500); return () => clearTimeout(id); }, [i, auto, steps.length]);
  if (!steps.length) return null;
  return (
    <section className="process">
      <h3>{e.category === 'clothing' ? t('steps') : t('process')}</h3>
      <div className="process-track">{steps.map((s, k) => (
        <button key={k} className={`process-dot ${k === i ? 'on' : ''} ${k < i ? 'done' : ''}`} onClick={() => { setI(k); setAuto(false); }}>
          <span>{k + 1}</span><em>{s.step}</em>
        </button>))}
      </div>
      <div className="process-stage">
        <div className="process-art" style={{ ['--p' as string]: `${((i + 1) / steps.length) * 100}%` }}>
          <img src={url(e.illustration)} alt="" />
          <div className="process-reveal" />
        </div>
        <div key={i} className="process-card">
          <div className="process-n">{i + 1} / {steps.length}</div>
          <h4>{steps[i].step}</h4>
          <p>{steps[i].detail}</p>
          <div className="row">
            <button className="btn ghost" disabled={i === 0} onClick={() => { setI(i - 1); setAuto(false); }}>‹ {t('previous')}</button>
            <button className="btn ghost" onClick={() => { setI((i + 1) % steps.length); setAuto(false); }}>{t('next')} ›</button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------- Cards & badges ----------
export function TopicCard({ e, size = 'md', why }: { e: Entity; size?: 'sm' | 'md'; why?: string }) {
  const tx = useText(); const { catById } = useData(); const t = useT();
  const tt = tx.title(e); const c = catById.get(e.category);
  return (
    <a className={`card card-${size}`} href={href(`topic/${e.id}`)}>
      <div className="card-art">{e.photos.hero ? <Picture p={e.photos.hero} sizes="(min-width: 1400px) 400px, 45vw" /> : <><img src={url(e.illustration)} alt="" loading="lazy" /><em className="card-recon">{t('reconstruction')}</em></>}</div>
      <div className="card-body">
        <div className="card-kicker">{c ? tx.cat(c).text : ''}</div>
        <h3 lang={tt.lang}>{tt.text}</h3>
        {tt.lang !== 'en' && <div className="card-alt">{e.title.en}</div>}
        {size === 'md' && (() => { const sm = tx.summary(e); return <p lang={sm.lang}>{sm.text}</p>; })()}
        {why && <div className="card-why">{why}</div>}
        <div className="card-flags">{e.storyId && <span className="flag"><Icon name="play" size={14} />{t('stories')}</span>}{e.photos.hero && (e.photos.hero.kind !== 'photograph' ? <span className="flag"><Icon name="frame" size={14} />{t(e.photos.hero.kind === 'object' ? 'museumObjectShort' : 'artwork')}</span> : <span className="flag"><Icon name="camera" size={14} />{t('photograph')}</span>)}</div>
      </div>
    </a>
  );
}
export function VerifyBadge({ e }: { e: Entity }) {
  const t = useT();
  const label = e.verification === 'corroborated' ? t('verified') : e.verification === 'single-source' ? t('singleSource') : t('reviewPending');
  return <span className={`badge badge-${e.verification}`} title={`Research confidence: ${e.confidence}`}>{label}</span>;
}

// ---------- On-screen keyboard for touch kiosks ----------
const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
export function Keyboard({ onKey }: { onKey: (k: string) => void }) {
  return (
    <div className="kbd" role="group" aria-label="On-screen keyboard">
      {ROWS.map(r => <div key={r} className="kbd-row">{[...r].map(c => <button key={c} onClick={() => onKey(c)}>{c}</button>)}</div>)}
      <div className="kbd-row"><button className="wide" onClick={() => onKey(' ')}>space</button><button onClick={() => onKey('⌫')}>⌫</button><button onClick={() => onKey('clear')}>clear</button></div>
    </div>
  );
}

export const Empty = () => { const t = useT(); return <p className="muted">{t('notDocumented')}</p>; };
