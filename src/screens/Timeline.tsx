import { useMemo, useRef, useState } from 'react';
import { useData, useT } from '../data';
import { href } from '../router';

// Broad eras used only to group sourced events on screen; boundaries follow the periods named in entity sources.
const ERAS: [string, number, number][] = [['Before 1000 CE', -3000, 999], ['1000–1499', 1000, 1499], ['1500–1768', 1500, 1768], ['1769–1950', 1769, 1950], ['1951–today', 1951, 3000]];

export function TimelineScreen() {
  const { k, catById } = useData(); const t = useT();
  const [cat, setCat] = useState<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const events = useMemo(() => k.timeline.filter(e => !cat || e.category === cat), [k, cat]);
  const cats = [...new Set(k.timeline.map(e => e.category))];
  const eraOf = (y: number) => ERAS.find(([, a, b]) => y >= a && y <= b)?.[0] ?? '';
  return (
    <div className="timeline-page">
      <h1>{t('timeline')}</h1>
      <div className="chips">
        <button className={!cat ? 'on' : ''} onClick={() => setCat(null)}>{t('allThemes')}</button>
        {cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{catById.get(c)?.title.en ?? c}</button>)}
      </div>
      <div className="era-jump">{ERAS.map(([name]) => {
        const first = events.findIndex(e => eraOf(e.sortYear) === name);
        return <button key={name} disabled={first < 0} onClick={() => strip.current?.querySelectorAll('.tl-event')[first]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })}>{name}</button>;
      })}</div>
      <div className="tl-strip" ref={strip}>
        <div className="tl-line" />
        {events.map((ev, i) => {
          const newEra = i === 0 || eraOf(events[i - 1].sortYear) !== eraOf(ev.sortYear);
          return <div key={i} className={`tl-event ${i % 2 ? 'down' : 'up'}`}>
            {newEra && <div className="tl-era">{eraOf(ev.sortYear)}</div>}
            <div className="tl-dot" />
            <a className="tl-card" href={href(`topic/${ev.entityId}`)}>
              <b>{ev.date}</b><p>{ev.label}</p><small>{ev.entityTitle}</small>
            </a>
          </div>;
        })}
      </div>
    </div>
  );
}
