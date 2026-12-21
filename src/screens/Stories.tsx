import { useData, useT, useText } from '../data';
import { href } from '../router';
import { Icon, Tx } from '../components/media';
import { Cover } from './Home';

export function StoriesScreen() {
  const { k, byId, catById } = useData(); const t = useT(); const tx = useText();
  const groups = k.categories.map(c => ({ c, list: k.stories.filter(s => s.category === c.id) })).filter(g => g.list.length);
  return (
    <div className="stories-page">
      <h1>{t('stories')}</h1>
      {groups.map(({ c, list }) => (
        <section key={c.id}>
          <Tx txt={tx.cat(catById.get(c.id)!)} as="h2" className="section-h" />
          <div className="story-grid">{list.map(s => {
            const e = byId.get(s.entityId)!; const v = s.scenes.map(sc => tx.voice(sc.voice)); const secs = v.reduce((n, x) => n + (x?.duration ?? 0), 0);
            return <a key={s.id} className="story-tile" href={href(`story/${s.id}`)}>
              <Cover e={e} sizes="(min-width: 1400px) 460px, 45vw" />
              <div><span className="play-dot"><Icon name="play" size={18} /></span><Tx txt={tx.story(s)} as="b" /><small>{tx.title(e).text} · {Math.floor(secs / 60)}:{String(Math.round(secs % 60)).padStart(2, '0')}</small></div>
            </a>;
          })}</div>
        </section>
      ))}
    </div>
  );
}
