import { useEffect, useMemo, useRef, useState } from 'react';
import { useData, useT, useText, url } from '../data';
import { Btn, Chips, Icon, ScreenHead, Tx, usePages } from '../ui/kit';
import { say } from '../core/media';
import { href } from '../router';
import L from '../../content/experience/newa-letters.json';
const MAP = L.map as Record<string, string>; export const toNewa = (s: string) => [...s].map(c => MAP[c] ?? c).join('');

/** Word cards: sourced Nepal Bhasa words, heard, turned over and traced back to their topic. */
export function LanguageScreen() {
  const { k, catById } = useData(); const t = useT(); const tx = useText(); const words = useMemo(() => k.vocab.filter(v => v.term), [k]); const cats = [...new Set(words.map(v => v.category))]; const [cat, setCat] = useState<string | null>(null); const [flip, setFlip] = useState<Set<string>>(new Set());
  const list = words.filter(v => !cat || v.category === cat); const { page, nav, i: pi } = usePages(list, 8, cat ?? '');
  return <div className="lang"><ScreenHead title={t('language')} lede={t('languageLede')}>{nav}</ScreenHead><Chips items={[{ id: null, label: t('allThemes') }, ...cats.map(c => ({ id: c, label: <Tx txt={tx.cat(catById.get(c)!)} /> }))]} on={cat} set={setCat} />
    <div className="cards" data-stagger key={`${cat}${pi}`}>{page.map((v, i) => { const key = `${v.entityId}${v.romanized}`; const on = flip.has(key); return <div key={key} className={`wcard ${on ? 'on' : ''} wc${i % 4}`}>
      <button className="wcard-b" onClick={() => setFlip(s => { const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n; })}><span className="wcard-in" key={on ? 'm' : 'w'}>{on ? <Tx txt={tx.or(v.meaning, v.meaningNe)} className="wc-mean" /> : <><b lang="new">{v.term}</b><i>{v.romanized}</i></>}</span><small><Icon name="replay" />{on ? v.romanized : t('flip')}</small></button>
      <div className="wcard-f">{v.voice && <Btn icon="volume" kind="quiet" onClick={() => say(url(v.voice!.audio))} aria-label={`${t('listen')}: ${v.romanized}`} />}<a href={href(`topic/${v.entityId}`)} >{tx.title(k.entities.find(e => e.id === v.entityId)!).text}</a></div></div>; })}</div>
    <footer className="foot"><span className="langnote">{t('syntheticVoice')} · {t('statusUnverified')}</span><Btn icon="pen" to="script">{t('scriptDoor')}</Btn></footer></div>;
}
type G = { d: string; n: string; name: string };
/** Trace the letters of Nepal Lipi in Prachalit or Ranjana. Coverage is measured against the rendered letter itself. */
export function ScriptScreen() {
  const t = useT(); const [face, setFace] = useState<'newa' | 'ranjana'>('newa'); const [row, setRow] = useState<'vowels' | 'consonants' | 'digits'>('consonants'); const letters = L.rows[row] as G[]; const [i, setI] = useState(0); const g = letters[Math.min(i, letters.length - 1)]; const { k } = useData();
  const words = useMemo(() => k.vocab.filter(v => v.term && /^[\u0900-\u097F ]+$/.test(v.term) && [...v.term].length <= 9), [k]); const eg = words.filter(w => w.term!.includes(g.d)).slice(0, 3); const cv = useRef<HTMLCanvasElement>(null); const goal = useRef<Uint8ClampedArray | null>(null); const [score, setScore] = useState(0); const S = 640; const fam = face === 'newa' ? '"Noto Sans Newa"' : '"Nithya Ranjana"';
  const ink = useRef('currentColor');
  const clear = () => { cv.current!.getContext('2d')!.clearRect(0, 0, S, S); setScore(0); };
  useEffect(() => { let ok = true; clear(); document.fonts.load(`400px ${fam}`, g.n).then(() => { if (!ok) return; const o = document.createElement('canvas'); o.width = o.height = S; const x = o.getContext('2d')!; x.font = `400px ${fam}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(g.n, S / 2, S / 2); goal.current = x.getImageData(0, 0, S, S).data; }); return () => { ok = false; }; }, [g.n, fam]);
  const last = useRef<[number, number] | null>(null); const pos = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height] as [number, number]; };
  const measure = () => { const a = goal.current; if (!a) return; const ink = cv.current!.getContext('2d')!.getImageData(0, 0, S, S).data; let hit = 0, all = 0, stray = 0; for (let p = 3; p < a.length; p += 28) { const q = a[p] > 60, u = ink[p] > 60; if (q) { all++; if (u) hit++; } else if (u) stray++; } setScore(all ? Math.max(0, Math.min(100, Math.round((hit / all - stray / all / 5) * 112))) : 0); };
  const good = score >= 75;
  return <div className="script"><section className="script-pad"><div className={`pad f-${face} ${good ? 'good' : ''}`}><span className="pad-guide" aria-hidden key={`${face}${g.n}`}>{g.n}</span><canvas ref={cv} width={S} height={S} aria-label={`${t('trace')}: ${g.d}`} onPointerDown={e => { last.current = pos(e); ink.current = getComputedStyle(e.currentTarget).getPropertyValue('--stroke').trim() || ink.current; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (!last.current) return; const c = cv.current!.getContext('2d')!; const p = pos(e); c.strokeStyle = ink.current; c.lineWidth = 38; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...last.current); c.lineTo(...p); c.stroke(); last.current = p; }} onPointerUp={() => { last.current = null; measure(); }} onPointerCancel={() => { last.current = null; }} />{good && <span className="pad-ok" aria-hidden><Icon name="check" /></span>}</div>
      <div className="pad-row"><Btn icon="replay" onClick={clear}>{t('clear')}</Btn><div className={`meter ${good ? 'good' : ''}`} role="meter" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} aria-label={t('trace')}><i style={{ width: `${score}%` }} /></div><Btn icon="next" kind="primary" onClick={() => setI((i + 1) % letters.length)}>{t('next')}</Btn></div></section>
    <section className="script-side"><ScreenHead title={t('scriptDoor')} /><div className="row script-ctl"><div className="seg"><button className={face === 'newa' ? 'on' : ''} onClick={() => setFace('newa')}>{t('prachalit')}</button><button className={face === 'ranjana' ? 'on' : ''} onClick={() => setFace('ranjana')}>{t('ranjana')}</button></div><div className="seg">{(['vowels', 'consonants', 'digits'] as const).map(r => <button key={r} className={row === r ? 'on' : ''} onClick={() => { setRow(r); setI(0); }}>{t(r)}</button>)}</div></div>
      <div className={`glyphs f-${face}`} key={`${face}${row}`}>{letters.map((x, n) => <button key={x.n} className={x.n === g.n ? 'on' : ''} onClick={() => setI(n)}><b>{x.n}</b><small>{x.d} · {x.name}</small></button>)}</div>
      {eg.length > 0 && <div className={`egs f-${face}`}>{eg.map(w => <a key={w.romanized} href={href(`topic/${w.entityId}`)}><b>{toNewa(w.term!)}</b><span lang="new">{w.term}</span><small>{w.romanized}</small></a>)}</div>}<p className="muted script-note">{t('scriptNote')}</p></section></div>;
}
export { Icon };
