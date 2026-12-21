import { useEffect, useState } from 'react';
import { useData, useT, useText } from '../data';
import { useSettings } from '../core/store';
import { Btn, Rail, Icon, Tx, LangNote, LivingPhoto, Credit, Picture, useScene } from '../ui/kit';
import { href } from '../router';
import scenes from '../../content/experience/scenes.json';
import type { Entity, Photo } from '../types';

/** Doorways into the museum. `p` is the topic whose photograph hangs in the door. */
export const DOORS: { to: string; k: string; icon: string; p: string; size: 'l' | 'm' | 's' }[] = [
  { to: 'stories', k: 'stories', icon: 'story', p: 'newar-people', size: 'l' }, { to: 'explore', k: 'explore', icon: 'grid', p: 'patan-durbar-square', size: 'm' },
  { to: 'calendar', k: 'calendar', icon: 'calendar', p: 'bisket-jatra', size: 's' }, { to: 'map', k: 'map', icon: 'map', p: 'lalitpur-city', size: 'm' }, { to: 'music', k: 'musicDoor', icon: 'drum', p: 'dhime', size: 'l' },
  { to: 'food', k: 'foodDoor', icon: 'bowl', p: 'samay-baji', size: 's' }, { to: 'clothing', k: 'clothingDoor', icon: 'dress', p: 'haku-patasi', size: 'm' }, { to: 'architecture', k: 'architectureDoor', icon: 'temple', p: 'krishna-mandir', size: 'l' },
  { to: 'play', k: 'play_', icon: 'puzzle', p: 'newar-mask-making', size: 's' }, { to: 'script', k: 'scriptDoor', icon: 'pen', p: 'ranjana-script', size: 'm' }, { to: 'language', k: 'language', icon: 'sound', p: 'nepal-bhasa', size: 's' },
  { to: 'watch', k: 'watch', icon: 'film', p: 'dhime-baja-groups', size: 'm' }, { to: 'listen', k: 'listenDoor', icon: 'listen', p: 'newar-music-tradition', size: 'l' }, { to: 'photos', k: 'photos', icon: 'photos', p: 'newar-pottery', size: 's' },
  { to: 'timeline', k: 'timeline', icon: 'timeline', p: 'history-of-lalitpur', size: 'm' }, { to: 'guides', k: 'guides', icon: 'guide', p: 'jyapu-community', size: 'l' }, { to: 'connections', k: 'connections', icon: 'link', p: 'golden-temple-hiranya-varna-mahavihar', size: 's' },
  { to: 'quiz', k: 'quiz', icon: 'quiz', p: 'lakhe-dance', size: 'm' }, { to: 'about', k: 'aboutSamaj', icon: 'info', p: 'jyapu-samaj-lalitpur', size: 's' },
];
export function Home() {
  const t = useT(); const tx = useText(); const { byId } = useData(); const sc = useScene(); const { reduced } = useSettings();
  const list = scenes.home.map(sc).filter(Boolean) as { e: Entity; p: Photo }[]; const [i, setI] = useState(() => new Date().getMinutes() % Math.max(1, list.length));
  useEffect(() => { if (reduced) return; const id = setTimeout(() => setI(n => (n + 1) % list.length), 14000); return () => clearTimeout(id); }, [i, reduced]);
  const cur = list[i]; const ti = tx.title(cur.e), su = tx.summary(cur.e);
  return <div className="home">
    <div className="home-env" key={cur.p.id}><LivingPhoto p={cur.p} seed={i} playing /></div><div className="home-shade" />
    <section className="home-feature" key={`t${cur.e.id}`}>
      <Tx txt={ti} as="h1" />{ti.lang !== 'en' && ti.text !== cur.e.title.en && <span className="alt" lang="en">{cur.e.title.en}</span>}<Tx txt={su} as="p" />
      <div className="row"><Btn icon="next" kind="primary big" to={`topic/${cur.e.id}`}>{t('enter')}</Btn>{cur.e.storyId && <Btn icon="play" kind="big glass" to={`story/${cur.e.storyId}`}>{t('watchStory')}</Btn>}</div>
      <LangNote txt={su} />
    </section>
    <div className="home-credit"><Credit p={cur.p} animated /></div>
    <Rail className="doors-rail"><div className="doors">{DOORS.map(d => { const e = byId.get(d.p); return <a key={d.to} href={href(d.to)} className={`door door-${d.size}`}><span className="door-pic">{e?.photos.hero && <Picture p={e.photos.hero} sizes="320px" />}</span><span className="door-t"><Icon name={d.icon} /><b>{t(d.k)}</b></span></a>; })}</div></Rail>
  </div>;
}
