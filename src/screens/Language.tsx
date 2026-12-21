import { useEffect, useMemo, useRef, useState } from 'react';
import { useData, useT, useText, url } from '../data';
import { Icon, Tx, LangNote } from '../components/media';
import { href } from '../router';

export function LanguageLab() {
  const { k, catById } = useData(); const t = useT(); const tx = useText();
  const say = (u: string) => { const a = new Audio(url(u)); a.play().catch(() => {}); };
  const [cat, setCat] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<Set<number>>(new Set());
  const cards = k.vocab.filter(v => !cat || v.category === cat);
  const cats = [...new Set(k.vocab.map(v => v.category))];
  const traceable = useMemo(() => k.vocab.filter(v => v.term && /[\u0900-\u097F]/.test(v.term) && [...v.term].length <= 8), [k]);
  return (
    <div className="lang-lab">
      <h1>{t('language')}</h1>
      {(() => { const le = k.entities.find(e => e.id === 'nepal-bhasa-basic-vocabulary') ?? k.entities.find(e => e.category === 'language'); if (!le) return null; const sm = tx.summary(le);
        return <><Tx txt={sm} as="p" className="lede" /><LangNote txt={sm} /></>; })()}
      {traceable.length > 0 && <Tracer words={traceable} />}
      <h2 className="section-h">{t('vocabulary')} <small>({cards.length})</small></h2>
      <div className="chips">
        <button className={!cat ? 'on' : ''} onClick={() => setCat(null)}>{t('allThemes')}</button>
        {cats.map(c => { const cc = catById.get(c); return <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{cc ? <Tx txt={tx.cat(cc)} /> : c}</button>; })}
      </div>
      <div className="vocab-grid">{cards.map((v, i) => {
        const on = flipped.has(i);
        return <button key={`${v.romanized}-${i}`} className={`vocab ${on ? 'flipped' : ''}`} onClick={() => setFlipped(s => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })}>
          <div className="vocab-front">{v.term && <div className="term-dev" lang="new">{v.term}</div>}<div className="term-rom">{v.romanized}</div>
            {v.voice && <span className="vocab-say" role="button" aria-label={t('listen')} onClick={e => { e.stopPropagation(); say(v.voice!.audio); }}><Icon name="volume" size={20} /></span>}
            <small>{t('flip')}{v.voice && <> · {t('syntheticVoice')} · {t('statusUnverified')}</>}</small></div>
          <div className="vocab-back"><div className="term-mean">{v.meaning}</div><a href={href(`topic/${v.entityId}`)} onClick={e => e.stopPropagation()}>{t('learnedFrom')}: {v.entityTitle}</a></div>
        </button>;
      })}</div>
    </div>
  );
}

/** Trace sourced Devanagari words with a finger; coverage is measured against the rendered glyphs. */
function Tracer({ words }: { words: { term: string | null; romanized: string; meaning: string }[] }) {
  const t = useT();
  const [i, setI] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  const glyph = useRef<ImageData | null>(null);
  const [score, setScore] = useState(0);
  const w = words[i % words.length];
  const W = 720, H = 260;
  const font = (n: number) => `${n}px "Noto Sans Devanagari", sans-serif`;
  const size = Math.min(170, Math.floor(1100 / Math.max(2, [...(w.term ?? '')].length)));
  useEffect(() => {
    const c = cv.current!; const g = c.getContext('2d')!;
    g.clearRect(0, 0, W, H);
    const off = document.createElement('canvas'); off.width = W; off.height = H; const o = off.getContext('2d')!;
    o.font = font(size); o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(w.term ?? '', W / 2, H / 2);
    glyph.current = o.getImageData(0, 0, W, H); setScore(0);
  }, [i, w.term, size]);
  const draw = useRef(false); const last = useRef<[number, number] | null>(null);
  const pos = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height] as [number, number]; };
  const measure = () => {
    const ink = cv.current!.getContext('2d')!.getImageData(0, 0, W, H).data; const gl = glyph.current!.data;
    let hit = 0, total = 0, stray = 0;
    for (let p = 3; p < gl.length; p += 16) { const g = gl[p] > 60, u = ink[p] > 60; if (g) { total++; if (u) hit++; } else if (u) stray++; }
    setScore(total ? Math.max(0, Math.round(((hit / total) - stray / (total * 4)) * 100)) : 0);
  };
  return (
    <section className="tracer">
      <div className="tracer-head"><h2 className="section-h">{t('trace')}</h2><span>{w.romanized} — {w.meaning}</span></div>
      <div className="tracer-pad">
        <div className="tracer-guide" style={{ font: font(size) }}>{w.term}</div>
        <canvas ref={cv} width={W} height={H}
          onPointerDown={e => { draw.current = true; last.current = pos(e); (e.target as Element).setPointerCapture(e.pointerId); }}
          onPointerMove={e => { if (!draw.current) return; const g = cv.current!.getContext('2d')!; const p = pos(e); g.strokeStyle = '#9c3b26'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...last.current!); g.lineTo(...p); g.stroke(); last.current = p; }}
          onPointerUp={() => { draw.current = false; measure(); }} />
      </div>
      <div className="row">
        <div className="meter"><div style={{ width: `${score}%` }} /></div><b>{score}%</b>
        <button className="btn ghost" onClick={() => { cv.current!.getContext('2d')!.clearRect(0, 0, W, H); setScore(0); }}>{t('clear')}</button>
        <button className="btn" onClick={() => setI(i + 1)}>{t('next')} ›</button>
      </div>
    </section>
  );
}
