import { useEffect, useState } from 'react';
import { url, useData, useT, useText } from '../data';
import { useSettings } from '../core/store';
import { Btn, Icon, Tx, LangNote, LivingPhoto, Credit, Picture, useScene } from '../ui/kit';
import { href } from '../router';
import scenes from '../../content/experience/scenes.json';
import type { Entity, Photo } from '../types';
import featured from '../../content/experience/featured.json';
import { useCollection, useTwo, type CollectionObject } from '../core/collection';

import { GROUP_ORDER, ObjName } from './Collection';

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
  const t = useT(); const tx = useText(); const { byId } = useData(); const sc = useScene(); const { reduced } = useSettings(); const c = useCollection(); const two = useTwo();
  const topics = scenes.home.map(sc).filter(Boolean) as { e: Entity; p: Photo }[];
  // The museum's own collection leads: the first slide is one of its objects, and objects alternate with the topic scenes.
  const objs = c ? featuredObjects(c.objects) : [];
  const list: Slide[] = []; for (let n = 0; n < Math.max(topics.length, objs.length); n++) { if (objs[n]) list.push({ o: objs[n] }); if (topics[n]) list.push(topics[n]); }
  const [i, setI] = useState(0); const len = Math.max(1, list.length);
  useEffect(() => { if (reduced) return; const id = setTimeout(() => setI(n => (n + 1) % len), 14000); return () => clearTimeout(id); }, [i, reduced, len]);
  const cur = list[i % len];
  return <div className="home">
    <section className="home-hero">
      {cur && 'o' in cur ? <ObjectSlide o={cur.o} total={c!.objects.length} two={two} /> : cur && <>
        <div className="home-env" key={cur.p.id}><LivingPhoto p={cur.p} seed={i} playing /></div><div className="home-shade" />
        <TopicSlide e={cur.e} tx={tx} t={t} />
        <div className="home-credit"><Credit p={cur.p} animated /></div></>}
      <div className="home-dots" aria-hidden="true">{list.map((x, n) => <i key={n} className={`${n === i % len ? 'on' : ''} ${'o' in x ? 'col' : ''}`} />)}</div>
    </section>
    <nav className="journeys" aria-label={t('chooseTheme')} data-stagger><CollectionCard />{JOURNEYS.map((j, n) => { const e = byId.get(j.p); return <a key={j.to} href={href(j.to)} className="journey">
      <span className="journey-pic">{e?.photos.hero && <Picture p={e.photos.hero} sizes="460px" />}</span>
      <span className="journey-t"><span className="journey-icon"><Icon name={j.icon} /></span><b>{t(j.k)}</b><small>{j.rooms.map(r => t(r)).join(' · ')}</small></span>
      <Icon name="next" />
    </a>; })}</nav>
  </div>;
}
type Slide = { e: Entity; p: Photo } | { o: CollectionObject };
function TopicSlide({ e, tx, t }: { e: Entity; tx: ReturnType<typeof useText>; t: ReturnType<typeof useT> }) {
  const ti = tx.title(e), su = tx.summary(e);
  return <div className="home-feature" key={`t${e.id}`} data-stagger>
    <Tx txt={ti} as="h1" />
    {ti.lang !== 'en' && ti.text !== e.title.en && <span className="alt" lang="en">{e.title.en}</span>}
    <Tx txt={su} as="p" />
    <div className="row"><Btn icon="next" kind="primary big" to={`topic/${e.id}`}>{t('enter')}</Btn>{e.storyId && <Btn icon="play" kind="big glass" to={`story/${e.storyId}`}>{t('watchStory')}</Btn>}</div>
    <LangNote txt={su} />
  </div>;
}
/** One object of the museum, its photograph shown whole beside the catalogue's own words. */
function ObjectSlide({ o, total, two }: { o: CollectionObject; total: number; two: ReturnType<typeof useTwo> }) {
  const t = useT(); const d = two(o.description); const p = o.photos[0];
  return <div className="home-obj" key={o.id}>
    <div className="home-obj-pic"><img src={url(p.large)} alt="" draggable={false} /></div>
    <div className="home-feature home-obj-t" data-stagger>
      <span className="home-obj-kicker"><Icon name="vessel" />{t('collectionTitle')}</span>
      <ObjName o={o} as="h1" />
      {d && <Tx txt={d} as="p" />}
      <div className="row"><Btn icon="next" kind="primary big" to={`collection/${o.n}`}>{t('enter')}</Btn><Btn icon="grid" kind="big glass" to="collection">{t('allObjects')} · {total}</Btn></div>
      {d && <LangNote txt={d} />}
      <span className="home-obj-src"><Icon name="frame" size={14} /> {t('collectionSource')}</span>
    </div>
  </div>;
}
/** One object of each material, with a sharp photograph and a description: of those, the one the museum photographed most. */
function featuredObjects(all: CollectionObject[]) {
  const ok = all.filter(o => o.photos[0] && o.photos[0].w >= 1200 && o.description);
  return GROUP_ORDER.flatMap(g => { const x = ok.filter(o => o.groups[0] === g); return x.length ? [[...x].sort((a, b) => b.photos.length - a.photos.length || a.n - b.n)[0]] : []; });
}
/** The museum's own collection leads the journeys: one object of each material, as the catalogue photographed it. */
function CollectionCard() {
  const t = useT(); const c = useCollection();
  const pics = c ? GROUP_ORDER.map(g => c.objects.find(o => o.groups[0] === g && o.photos[0])?.photos[0]).filter(Boolean).slice(0, 4) : [];
  return <a href={href('collection')} className="journey journey-col">
    <span className="journey-mosaic" aria-hidden="true">{pics.map(p => <img key={p!.small} src={url(p!.small)} alt="" draggable={false} />)}</span>
    <span className="journey-t"><span className="journey-icon"><Icon name="vessel" /></span><b>{t('collectionTitle')}</b><small>{c ? <>{c.objects.length} {t('objects')} · </> : null}{t('collectionSource')}</small></span>
    <Icon name="next" />
  </a>;
}
