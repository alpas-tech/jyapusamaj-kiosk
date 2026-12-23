import { useEffect, useState } from 'react';
import { useData, useT, useText } from '../data';
import { useSettings } from '../core/store';
import { Btn, Icon, Tx, LangNote, LivingPhoto, Credit, Picture, useScene } from '../ui/kit';
import { href } from '../router';
import scenes from '../../content/experience/scenes.json';
import type { Entity, Photo } from '../types';
import featured from '../../content/experience/featured.json';

/** The four journeys of the museum. `p` is the topic whose photograph hangs on the card; `rooms` name what is inside. */
export const JOURNEYS: { to: string; k: string; icon: string; p: string; rooms: string[] }[] = [
  { to: 'explore', k: 'explore', icon: 'grid', p: featured.journeys.explore, rooms: ['architectureDoor', 'musicDoor', 'foodDoor', 'clothingDoor'] },
  { to: 'stories', k: 'stories', icon: 'story', p: featured.journeys.stories, rooms: ['storyFilms', 'watch', 'listenDoor', 'photos'] },
  { to: 'timeline', k: 'timePlace', icon: 'calendar', p: featured.journeys.timePlace, rooms: ['timeline', 'calendar', 'map'] },
  { to: 'play', k: 'play_', icon: 'puzzle', p: featured.journeys.play, rooms: ['quiz', 'language', 'scriptDoor'] },
];
/** Earlier screens link to doors by key; they now open the journey that holds them. */
export const DOORS = JOURNEYS.map(j => ({ ...j, size: 'm' as const }));

export function Home() {
  const t = useT(); const tx = useText(); const { byId } = useData(); const sc = useScene(); const { reduced } = useSettings();
  const list = scenes.home.map(sc).filter(Boolean) as { e: Entity; p: Photo }[]; const [i, setI] = useState(() => new Date().getMinutes() % Math.max(1, list.length));
  useEffect(() => { if (reduced) return; const id = setTimeout(() => setI(n => (n + 1) % list.length), 14000); return () => clearTimeout(id); }, [i, reduced]);
  const cur = list[i]; const ti = tx.title(cur.e), su = tx.summary(cur.e);
  return <div className="home">
    <section className="home-hero">
      <div className="home-env" key={cur.p.id}><LivingPhoto p={cur.p} seed={i} playing /></div><div className="home-shade" />
      <div className="home-feature" key={`t${cur.e.id}`} data-stagger>
        <Tx txt={ti} as="h1" />
        {ti.lang !== 'en' && ti.text !== cur.e.title.en && <span className="alt" lang="en">{cur.e.title.en}</span>}
        <Tx txt={su} as="p" />
        <div className="row"><Btn icon="next" kind="primary big" to={`topic/${cur.e.id}`}>{t('enter')}</Btn>{cur.e.storyId && <Btn icon="play" kind="big glass" to={`story/${cur.e.storyId}`}>{t('watchStory')}</Btn>}</div>
        <LangNote txt={su} />
      </div>
      <div className="home-dots" aria-hidden="true">{list.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</div>
      <div className="home-credit"><Credit p={cur.p} animated /></div>
    </section>
    <nav className="journeys" aria-label={t('chooseTheme')} data-stagger>{JOURNEYS.map((j, n) => { const e = byId.get(j.p); return <a key={j.to} href={href(j.to)} className="journey">
      <span className="journey-pic">{e?.photos.hero && <Picture p={e.photos.hero} sizes="460px" />}</span>
      <span className="journey-t"><span className="journey-icon"><Icon name={j.icon} /></span><b>{t(j.k)}</b><small>{j.rooms.map(r => t(r)).join(' · ')}</small></span>
      <Icon name="next" />
    </a>; })}</nav>
  </div>;
}
