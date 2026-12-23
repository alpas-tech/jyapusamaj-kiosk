import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useData, useT, useText } from '../data';
import { Btn, Cover, Icon, LangNote, ScreenHead, Tx, Picture, Credit } from '../ui/kit';
import { NewaWord } from '../ui/Logo';
import { href } from '../router';
import { url } from '../data';
import type { Entity } from '../types';
import detailed from '../../content/experience/puzzle.json';
import featured from '../../content/experience/featured.json';
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const GAMES = [['memory', 'photos'], ['puzzle', 'puzzle'], ['order', 'steps'], ['match', 'sound']] as const;

/** The games room: four photograph cards and the quiz, one tap from each game. */
export function PlayScreen({ game }: { game?: string }) {
  const t = useT(); const { byId } = useData(); const pics = featured.puzzlePictures;
  if (game === 'memory') return <Memory />; if (game === 'puzzle') return <Puzzle />; if (game === 'order') return <Order />; if (game === 'match') return <Match />;
  return <div className="play"><ScreenHead title={t('play_')} />
    <div className="play-grid" data-stagger>
      {GAMES.map(([g, i], n) => <a key={g} className={`game g${n}`} href={href(`play/${g}`)}>
        {byId.get(pics[n]) && <Cover e={byId.get(pics[n])!} label={false} />}
        <span className="game-t"><span className="game-ic"><Icon name={i} /></span><b>{t(`game_${g}`)}</b><small>{t(`game_${g}_d`)}</small></span>
        <span className="game-go"><Icon name="next" /></span></a>)}
      <a className="game g4 game-quiz" href={href('quiz')}><span className="game-mark" aria-hidden><Icon name="quiz" /></span>
        <span className="game-t"><span className="game-ic"><Icon name="quiz" /></span><b>{t('quiz')}</b><small>{t('quizIntro')}</small></span>
        <span className="game-go"><Icon name="next" /></span></a>
    </div></div>;
}

/** The calm celebration at the end of every game. */
const Won = ({ again, e, note }: { again: () => void; e?: Entity; note?: string }) => {
  const t = useT(); const tx = useText();
  return <div className="won" role="status"><span className="won-badge" aria-hidden><Icon name="check" /></span>
    <div className="won-t"><h2>{t('wellDone')}</h2>{note && <p>{note}</p>}</div>
    <div className="row"><Btn icon="replay" kind="primary" onClick={again}>{t('playAgain')}</Btn>{e && <Btn icon="info" to={`topic/${e.id}`}>{tx.title(e).text}</Btn>}<Btn icon="puzzle" to="play">{t('play_')}</Btn></div></div>;
};
/** Head of a game: title, how to play, and one row of controls (progress and a fresh round). */
const GameHead = ({ g, again, children }: { g: string; again: () => void; children?: React.ReactNode }) => {
  const t = useT();
  return <ScreenHead title={t(`game_${g}`)} lede={t(`game_${g}_d`)}><div className="game-bar">{children}<Btn icon="shuffle" kind="quiet" onClick={again} aria-label={t('playAgain')} /></div></ScreenHead>;
};
const Dots = ({ n, on }: { n: number; on: number }) => <span className="dots" aria-hidden>{Array.from({ length: n }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</span>;
const photographs = (l: Entity[]) => l.filter(e => e.photos.hero?.kind === 'photograph');

function Memory() {
  const { k } = useData(); const t = useT(); const tx = useText(); const [round, setRound] = useState(0);
  const deck = useMemo(() => { const p = shuffle(photographs(k.entities)); const seen = new Set<string>(); const six = p.filter(e => !seen.has(e.photos.hero!.id) && seen.add(e.photos.hero!.id)).slice(0, 6); return shuffle([...six, ...six]).map((e, i) => ({ e, i })); }, [k, round]);
  const [open, setOpen] = useState<number[]>([]); const [done, setDone] = useState<Set<string>>(new Set()); const [moves, setMoves] = useState(0); const [last, setLast] = useState<Entity | null>(null); const [miss, setMiss] = useState<number[]>([]);
  const tap = (i: number) => { if (open.length === 2 || open.includes(i) || done.has(deck[i].e.id)) return; const o = [...open, i]; setOpen(o); if (o.length === 2) { setMoves(m => m + 1); if (deck[o[0]].e.id === deck[i].e.id) { setDone(d => new Set(d).add(deck[i].e.id)); setLast(deck[i].e); setOpen([]); } else { setTimeout(() => setMiss(o), 650); setTimeout(() => { setOpen([]); setMiss([]); }, 1100); } } };
  const again = () => { setRound(r => r + 1); setOpen([]); setDone(new Set()); setMoves(0); setLast(null); setMiss([]); };
  const won = done.size === 6;
  return <div className={`gamebox memory ${won ? 'is-won' : ''}`}><GameHead g="memory" again={again}><Dots n={6} on={done.size} /><span className="score">{moves}</span></GameHead>
    <div className="mem" key={round} data-stagger>{deck.map(({ e, i }) => { const on = open.includes(i) || done.has(e.id); return <button key={`${round}${i}`} className={`mcard ${on ? 'on' : ''} ${done.has(e.id) ? 'done' : ''} ${miss.includes(i) ? 'miss' : ''}`} onClick={() => tap(i)} aria-label={on ? tx.title(e).text : t('card')}><span className="mback"><NewaWord /></span><span className="mface">{on && <Picture p={e.photos.hero!} sizes="400px" eager />}</span>{done.has(e.id) && <span className="mok" aria-hidden><Icon name="check" /></span>}</button>; })}</div>
    {last && !won && <p className="game-note" key={last.id}><Tx txt={tx.title(last)} as="b" /> <Tx txt={tx.summary(last)} /></p>}
    {won && <Won again={again} e={last!} />}</div>;
}
/** Photographs with detail in every tile, chosen by tools/puzzle.py (blank sky cannot be solved). */
const DETAILED = new Set<string>(detailed);
/** A photograph cut into tiles: tap two tiles to exchange them. */
function Puzzle() {
  const { k } = useData(); const t = useT(); const tx = useText(); const [round, setRound] = useState(0); const C = 4, R = 3;
  const e = useMemo(() => shuffle(photographs(k.entities).filter(x => DETAILED.has(x.photos.hero!.id)))[0], [k, round]); const p = e.photos.hero!;
  const mix = () => { let a: number[]; do a = shuffle([...Array(C * R).keys()]); while (a.every((x, i) => x === i)); return a; }; const [o, setO] = useState<number[]>(mix); const [sel, setSel] = useState<number | null>(null); useEffect(() => { setO(mix()); setSel(null); }, [round]); const won = o.every((x, i) => x === i);
  const tap = (i: number) => { if (won) return; if (sel === null) return setSel(i); const a = [...o]; [a[i], a[sel]] = [a[sel], a[i]]; setO(a); setSel(null); };
  const again = () => setRound(r => r + 1); const placed = o.filter((x, i) => x === i).length;
  return <div className={`gamebox puzzle ${won ? 'is-won' : ''}`}><GameHead g="puzzle" again={again}><span className="score">{placed} / {C * R}</span></GameHead>
    <div className="puzzle-b"><div className="jig-box"><div className={`jig ${won ? 'won-pic' : ''}`} style={{ '--ar': `${p.w / p.h}`, gridTemplateColumns: `repeat(${C}, 1fr)` } as CSSProperties}>{o.map((x, i) => <button key={i} className={`${sel === i ? 'on' : ''} ${x === i ? 'ok' : ''}`} onClick={() => tap(i)} aria-label={`${t('tile')} ${x + 1}`} style={{ backgroundImage: `url("${url(p.webp?.large ?? p.large)}")`, backgroundSize: `${C * 100}% ${R * 100}%`, backgroundPosition: `${(x % C) / (C - 1) * 100}% ${Math.floor(x / C) / (R - 1) * 100}%` }} />)}</div></div>
      {!won && <aside className="puzzle-goal"><div className="puzzle-pic"><Picture p={p} sizes="400px" eager /></div><Credit p={p} /></aside>}</div>
    {won && <Won again={again} e={e} note={tx.title(e).text} />}</div>;
}
function Order() {
  const { k } = useData(); const t = useT(); const tx = useText(); const [round, setRound] = useState(0);
  const e = useMemo(() => shuffle(k.entities.filter(x => x.process && x.process.length >= 4 && x.process.length <= 6))[0], [k, round]); const ne = tx.long(e)?.steps;
  const right = e.process!.map((s, i) => ({ step: tx.or(s.step, ne?.[i]?.[0]).text })); const opts = useMemo(() => shuffle(right.map((s, i) => ({ s, i }))), [e, tx.lang]);
  const [got, setGot] = useState(0); const [bad, setBad] = useState<number | null>(null); useEffect(() => { setGot(0); setBad(null); }, [e]);
  const tap = (i: number) => { if (i === got) { setGot(got + 1); setBad(null); } else { setBad(i); setTimeout(() => setBad(null), 700); } };
  const again = () => setRound(r => r + 1); const won = got === right.length;
  return <div className={`gamebox order ${won ? 'is-won' : ''}`}><GameHead g="order" again={again}><Dots n={right.length} on={got} /></GameHead>
    <div className="order-b"><div className="order-pic"><Cover e={e} /><Tx txt={tx.title(e)} as="h2" /></div>
      <ol className="order-done">{right.map((s, i) => <li key={i} className={i < got ? 'on' : i === got ? 'next' : ''}><i>{i < got ? <Icon name="check" /> : i + 1}</i>{i < got && <span>{s.step}</span>}</li>)}</ol>
      <div className="order-opts">{opts.map(({ s, i }) => <button key={i} disabled={i < got} className={bad === i ? 'bad' : ''} onClick={() => tap(i)}>{s.step}</button>)}</div></div>
    {won && <Won again={again} e={e} />}</div>;
}
function Match() {
  const { k } = useData(); const tx = useText(); const [round, setRound] = useState(0);
  const set5 = useMemo(() => { const seen = new Set<string>(); return shuffle(k.vocab.filter(v => v.term && v.meaning.length < 44)).filter(v => !seen.has(v.term!) && !seen.has(v.meaning) && seen.add(v.term!) && seen.add(v.meaning)).slice(0, 5); }, [k, round]); const right = useMemo(() => shuffle(set5), [set5]);
  const [a, setA] = useState<string | null>(null); const [ok, setOk] = useState<Set<string>>(new Set()); const [bad, setBad] = useState<string | null>(null); useEffect(() => { setA(null); setOk(new Set()); }, [set5]);
  const pick = (m: string) => { if (!a) return; if (m === a) { setOk(s => new Set(s).add(m)); setA(null); } else { setBad(m); setTimeout(() => setBad(null), 700); } };
  const again = () => setRound(r => r + 1); const won = ok.size === 5;
  return <div className={`gamebox match ${won ? 'is-won' : ''} ${a ? 'picking' : ''}`}><GameHead g="match" again={again}><Dots n={5} on={ok.size} /></GameHead>
    <div className="match-b"><div className="match-terms">{set5.map(v => <button key={v.term} className={`${a === v.term ? 'on' : ''} ${ok.has(v.term!) ? 'ok' : ''}`} disabled={ok.has(v.term!)} onClick={() => setA(v.term)}><b lang="new">{v.term}</b><small>{v.romanized}</small>{ok.has(v.term!) && <Icon name="check" />}</button>)}</div>
      <div className="match-means">{right.map(v => <button key={v.term} className={`${ok.has(v.term!) ? 'ok' : ''} ${bad === v.term ? 'bad' : ''}`} disabled={ok.has(v.term!)} onClick={() => pick(v.term!)} ><span>{tx.or(v.meaning, v.meaningNe).text}</span>{ok.has(v.term!) && <Icon name="check" />}</button>)}</div></div>
    {won && <Won again={again} />}</div>;
}
export function QuizScreen({ entityId }: { entityId?: string }) {
  const { k, byId } = useData(); const t = useT(); const tx = useText(); const [round, setRound] = useState(0);
  const qs = useMemo(() => { if (entityId) return k.quiz.filter(q => q.entityId === entityId).slice(0, 5); const p = shuffle(k.quiz); const one = [...new Map(p.map(q => [q.category, q])).values()]; return shuffle(one).slice(0, 5); }, [k, entityId, round]);
  const [i, setI] = useState(0); const [pick, setPick] = useState<number | null>(null); const [score, setScore] = useState(0); const again = () => { setRound(r => r + 1); setI(0); setPick(null); setScore(0); }; const e = entityId ? byId.get(entityId) : undefined;
  if (!qs.length) return <div className="center-panel"><h1>{t('noResults')}</h1><Btn icon="quiz" kind="primary" to="quiz">{t('quiz')}</Btn></div>;
  if (i >= qs.length) return <div className="quiz-end"><span className="quiz-medal" style={{ '--p': score / qs.length } as CSSProperties}><b dir="ltr">{score}<small>/ {qs.length}</small></b></span>
    <h1>{t('score')}</h1><div className="lamps">{qs.map((_, n) => <i key={n} className={n < score ? 'on' : ''} />)}</div>
    <div className="row"><Btn icon="replay" kind="primary big" onClick={again}>{t('playAgain')}</Btn>{e && <Btn icon="info" kind="big" to={`topic/${e.id}`}>{tx.title(e).text}</Btn>}<Btn icon="puzzle" kind="big" to="play">{t('play_')}</Btn></div></div>;
  const q0 = qs[i], src = byId.get(q0.entityId), q = tx.question(q0); const ans = pick !== null; const good = pick === q0.answer;
  return <div className="quiz" key={q0.id}><div className="quiz-pic">{src && <Cover e={src} eager />}{src?.photos.hero && <Credit p={src.photos.hero} />}</div>
    <section><div className="quiz-top"><span className="eyebrow">{t('question')} {i + 1} / {qs.length}</span><span className="lamps sm">{qs.map((_, n) => <i key={n} className={n < i ? 'done' : n === i ? 'on' : ''} />)}</span></div><Tx txt={q.q} as="h1" />
      <div className="opts" data-stagger>{q.options.map((o, n) => <button key={n} disabled={ans} className={ans ? n === q0.answer ? 'right' : n === pick ? 'wrong' : 'dim' : ''} onClick={() => { setPick(n); if (n === q0.answer) setScore(s => s + 1); }}><i>{ans && n === q0.answer ? <Icon name="check" /> : ans && n === pick ? <Icon name="close" /> : n + 1}</i><Tx txt={o} /></button>)}</div>
      <div className="quiz-foot">{ans ? <><p className={good ? 'ok' : 'no'}><b>{good ? t('correct') : t('notQuite')}</b> <Tx txt={q.explain} /></p><div className="row"><Btn icon="next" kind="primary big" onClick={() => { setI(i + 1); setPick(null); }}>{t('next')}</Btn>{src && <Btn icon="info" to={`topic/${src.id}`}>{t('readMore')}</Btn>}</div></> : <LangNote txt={q.q} />}</div></section></div>;
}
