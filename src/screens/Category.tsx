import { useState } from 'react';
import { useData, useT, useText } from '../data';
import { LangNote, Tx } from '../components/media';
import { TopicCard } from '../components/ui';
import { href } from '../router';

export function CategoryScreen({ id }: { id: string }) {
  const { k, catById } = useData(); const t = useT(); const tx = useText();
  const c = catById.get(id);
  const [sub, setSub] = useState<string | null>(null);
  if (!c) return <div className="pad"><a href={href('')}>{t('back')}</a></div>;
  const list = k.entities.filter(e => e.category === id && (!sub || e.subcategory === sub));
  return (
    <div className="category">
      <div className="crumbs"><a href={href('')}>{t('allThemes')}</a></div>
      <header className="cat-head">
        <Tx txt={tx.cat(c)} as="h1" />
        {tx.cat(c).lang !== 'en' && <div className="muted">{c.title.en}</div>}
        <Tx txt={tx.blurb(c)} as="p" className="lede" /><LangNote txt={tx.blurb(c)} />
        {c.subcategories.length > 1 && <div className="chips">
          <button className={!sub ? 'on' : ''} onClick={() => setSub(null)}>{t('allThemes')}</button>
          {c.subcategories.map(s => <button key={s} className={sub === s ? 'on' : ''} onClick={() => setSub(s)}><Tx txt={tx.sub(c, s)} as="span" /></button>)}
        </div>}
      </header>
      <div className="card-grid">{list.map(e => <TopicCard key={e.id} e={e} />)}</div>
    </div>
  );
}
