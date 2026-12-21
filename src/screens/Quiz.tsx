import { useMemo, useState } from 'react';
import { useData, useT, useTitle, useLang } from '../data';
import { LangNote, Icon } from '../components/media';
import { Cover } from './Home';
import { href } from '../router';

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function QuizScreen({ entityId }: { entityId?: string }) {
  const { k, byId } = useData(); const t = useT(); const title = useTitle(); const { lang } = useLang();
  const [round, setRound] = useState(0);
  const [started, setStarted] = useState(!!entityId);
  const qs = useMemo(() => {
    const pool = entityId ? k.quiz.filter(q => q.entityId === entityId) : k.quiz;
    // spread across categories for a general round
    const picked = entityId ? pool : shuffle([...new Map(shuffle(pool).map(q => [q.category, q])).values()]).concat(shuffle(pool)).filter((q, i, a) => a.indexOf(q) === i);
    return picked.slice(0, 5);
  }, [k, entityId, round]);
  const [i, setI] = useState(0); const [pick, setPick] = useState<number | null>(null); const [score, setScore] = useState(0);
  const restart = () => { setRound(r => r + 1); setI(0); setPick(null); setScore(0); };
  const e = entityId ? byId.get(entityId) : null;
  if (!started) return (
    <div className="quiz center"><h1>{t('quiz')}</h1><p className="lede">{t('quizIntro')}</p><button className="btn primary big" onClick={() => setStarted(true)}>{t('start')}</button></div>
  );
  if (!qs.length) return <div className="quiz center"><p>{t('noResults')}</p></div>;
  if (i >= qs.length) return (
    <div className="quiz center">
      <h1>{t('score')}: {score} / {qs.length}</h1>
      <div className="stars">{qs.map((_, n) => <span key={n} className={n < score ? 'on' : ''} />)}</div>
      <div className="row"><button className="btn primary" onClick={restart}>{t('playAgain')}</button>{e && <a className="btn" href={href(`topic/${e.id}`)}>{title(e.title)}</a>}</div>
    </div>
  );
  const q0 = qs[i]; const src = byId.get(q0.entityId);
  // Quiz text: draft Nepali where available (no Nepal Bhasa quiz text exists yet), else English.
  const useNe = lang !== 'en' && !!q0.i18n?.ne; const q = useNe ? { ...q0, ...q0.i18n.ne! } : q0;
  const qLang = useNe ? 'ne' as const : 'en' as const;
  const answered = pick !== null;
  return (
    <div className="quiz">
      <div className="quiz-top"><span>{t('question')} {i + 1} / {qs.length}</span><div className="quiz-bar"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div><span className="quiz-score">{score}</span></div>
      <div className="quiz-card">
      {src && <div className="quiz-art"><Cover e={src} sizes="40vw" /></div>}
      <div className="quiz-main">
      <h2 className="quiz-q" lang={qLang}>{q.q}</h2>
      <LangNote txt={{ lang: qLang, status: qLang === 'ne' ? 'draft' : 'source' }} />
      <div className="quiz-opts">{q.options.map((o, n) => (
        <button key={n} disabled={answered} className={answered ? (n === q.answer ? 'right' : n === pick ? 'wrong' : 'dim') : ''}
          onClick={() => { setPick(n); if (n === q.answer) setScore(s => s + 1); }} lang={qLang}>{o}</button>))}
      </div>
      {answered && <div className={`quiz-explain ${pick === q.answer ? 'ok' : 'no'}`}>
        <b>{pick === q.answer ? t('correct') : t('notQuite')}</b> {q.explain}
        <div className="row">
          {src && <a className="btn ghost" href={href(`topic/${src.id}`)}>{t('readMore')}: {title(src.title)}</a>}
          <button className="btn primary" onClick={() => { setI(i + 1); setPick(null); }}>{t('next')}<Icon name="next" /></button>
        </div>
      </div>}
      </div></div>
    </div>
  );
}
