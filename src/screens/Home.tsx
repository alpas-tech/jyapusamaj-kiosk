import { useEffect, useMemo, useState } from 'react';
import { useData, useT, useText, url, useLang, LANG_NAME } from '../data';
import { href } from '../router';
import { LivingPhoto, Picture, Credit, LangNote, Tx, Icon } from '../components/media';
import type { Entity, Lang } from '../types';

/** Cover image for anything: curated photograph if one exists, otherwise the labelled reconstruction. */
export function Cover({ e, sizes = '33vw', className = '' }: { e: Entity; sizes?: string; className?: string }) {
  const t = useT();
  return e.photos.hero
    ? <Picture p={e.photos.hero} sizes={sizes} className={className} alt={e.photos.hero.caption} />
    : <span className={`recon-cover ${className}`}><img src={url(e.illustration)} alt="" loading="lazy" /><em>{t('reconstruction')}</em></span>;
}

export function Home({ attract, onBegin }: { attract: boolean; onBegin: () => void }) {
  const { k, byId } = useData(); const t = useT(); const tx = useText(); const { setLang } = useLang();
  const reel = useMemo(() => k.entities.filter(e => e.photos.hero).sort((a, b) => +!!b.storyId - +!!a.storyId).slice(0, 18), [k]);
  const [i, setI] = useState(0);
  useEffect(() => { if (!attract || reel.length < 2) return; const id = setInterval(() => setI(n => (n + 1) % reel.length), 9000); return () => clearInterval(id); }, [attract, reel.length]);

  if (attract) {
    const e = reel[i];
    const begin = (l: Lang) => { setLang(l); onBegin(); };
    return (
      <div className="attract">
        {e?.photos.hero && <LivingPhoto key={e.id} p={e.photos.hero} seed={i} className="attract-photo" />}
        <div className="attract-veil" />
        <div className="attract-copy">
          <div className="kicker">यल · Lalitpur · ललितपुर</div>
          <h1>{t('appTitle')}</h1>
          <p>{t('appSubtitle')}</p>
          <div className="attract-begin">
            {(['new', 'ne', 'en'] as Lang[]).map(l => <button key={l} lang={l} className={`begin begin-${l}`} onClick={() => begin(l)}>{LANG_NAME[l]}</button>)}
          </div>
        </div>
        {e && <div className="attract-caption"><b>{tx.title(e).text}</b>{e.photos.hero && <Credit p={e.photos.hero} animated />}</div>}
      </div>
    );
  }

  const heroE = reel[0];
  const featured = k.stories.filter(s => byId.get(s.entityId)?.photos.hero).concat(k.stories.filter(s => !byId.get(s.entityId)?.photos.hero)).slice(0, 10);
  return (
    <div className="home">
      <section className="home-hero">
        {heroE?.photos.hero && <LivingPhoto p={heroE.photos.hero} className="home-hero-photo" seed={3} />}
        <div className="home-hero-copy">
          <div className="kicker">{k.entities.length} {t('topics')} · {k.stories.length} {t('stories')}</div>
          <h1>{t('chooseTheme')}</h1>
          <p className="lede">{t('appSubtitle')}</p>
          <div className="row">
            <a className="btn primary" href={href('stories')}><Icon name="story" />{t('stories')}</a>
            <a className="btn light" href={href('timeline')}>{t('timeline')}</a>
            <a className="btn light" href={href('language')}>{t('language')}</a>
          </div>
        </div>
        {heroE?.photos.hero && <div className="home-hero-credit"><a href={href(`topic/${heroE.id}`)}>{tx.title(heroE).text}</a> <Credit p={heroE.photos.hero} animated /></div>}
      </section>
      <section className="cat-grid">
        {k.categories.map(c => {
          const list = k.entities.filter(e => e.category === c.id);
          const cover = list.find(e => e.photos.hero) ?? list.find(e => e.storyId) ?? list[0];
          const ct = tx.cat(c);
          return (
            <a key={c.id} className="cat-tile" href={href(`category/${c.id}`)}>
              {cover && <Cover e={cover} sizes="25vw" />}
              <div className="cat-tile-body">
                <Tx txt={ct} as="h2" />
                <span className="count">{c.count} {t('topics')}</span>
              </div>
            </a>
          );
        })}
      </section>
      {featured.length > 0 && <section>
        <h2 className="section-h">{t('featuredStories')}</h2>
        <div className="story-strip">{featured.map(s => {
          const e = byId.get(s.entityId)!; const st = tx.story(s);
          return <a key={s.id} className="story-tile" href={href(`story/${s.id}`)}>
            <Cover e={e} sizes="360px" />
            <div><span className="play-dot"><Icon name="play" size={18} /></span><Tx txt={st} as="b" /><small>{s.scenes.length} · {tx.title(e).text}</small></div>
          </a>;
        })}<a className="story-tile more" href={href('stories')}><b>{t('stories')}</b><Icon name="next" /></a></div>
      </section>}
    </div>
  );
}
