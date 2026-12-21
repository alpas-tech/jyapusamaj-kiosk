import { useMemo, useState } from 'react';
import { useData, useT, useText } from '../data';
import { Backdrop, Btn, Chips, Cover, LivingPhoto, Credit, Rail, ScreenHead, TopicTile, Tx, LangNote, usePages } from '../ui/kit';
import { href } from '../router';
import type { Entity } from '../types';

/** All themes as a brick wall of unequal photographs; size follows the depth of the collection. */
export function Explore() {
  const { k } = useData(); const t = useT(); const tx = useText();
  const { page, nav } = usePages(k.categories, 10, '', 10);
  const cover = (id: string) => { const l = k.entities.filter(e => e.category === id && e.photos.hero?.kind === 'photograph'); return l.sort((a, b) => b.photos.gallery.length - a.photos.gallery.length)[0] ?? k.entities.find(e => e.category === id)!; };
  return <div className="explore"><Backdrop name="explore" dim="dark" /><ScreenHead title={t('chooseTheme')}>{nav}</ScreenHead>
    <div className="wall">{page.map((c, i) => <a key={c.id} href={href(`category/${c.id}`)} className={`tile wall-${i}`}><Cover e={cover(c.id)} label={false} /><span className="tile-t"><Tx txt={tx.cat(c)} as="b" /><small>{c.count} {t('topics')}</small></span></a>)}</div></div>;
}
const pretty = (s: string) => s.replace(/-/g, ' ');
export function CategoryScreen({ id, sub }: { id: string; sub?: string }) {
  const { k, catById } = useData(); const t = useT(); const tx = useText(); const c = catById.get(id); const [on, setOn] = useState<string | null>(sub ?? null);
  const all = useMemo(() => k.entities.filter(e => e.category === id), [k, id]); const list = on ? all.filter(e => e.subcategory === on) : all;
  const { page, nav, i } = usePages(list, 6, `${id}${on}`);
  const [focus, setFocus] = useState<Entity | null>(null); const lead = (focus && list.includes(focus) ? focus : null) ?? page.find(e => e.photos.hero) ?? page[0];
  const stories = k.stories.filter(s => s.category === id);
  if (!c) return <div className="center-panel"><h1>{t('notFound')}</h1><Btn icon="home" to="">{t('home')}</Btn></div>;
  const ct = tx.cat(c), b = tx.blurb(c); const lt = lead && tx.title(lead);
  return <div className="category">
    <div className="cat-hero" key={`${lead?.id}${i}`}>{lead?.photos.hero ? <LivingPhoto p={lead.photos.hero} playing /> : lead && <Cover e={lead} />}<div className="cat-hero-shade" />
      <div className="cat-head"><Tx txt={ct} as="h1" />{ct.lang !== 'en' && <span className="alt" lang="en">{c.title.en}</span>}<Tx txt={b} as="p" />{stories[0] && <Btn icon="story" kind="glass" to={`stories/${id}`}>{t('stories')} · {stories.length}</Btn>}</div>
      {lead && <div className="cat-lead"><b>{lt!.text}</b>{lead.photos.hero && <Credit p={lead.photos.hero} animated />}</div>}</div>
    <div className="cat-list">
      {c.subcategories.length > 1 && <Chips items={[{ id: null, label: t('allThemes') }, ...c.subcategories.map(s => { const x = tx.sub(c, s); return { id: s, label: <span lang={x.lang}>{pretty(x.text)}</span> }; })]} on={on} set={setOn} />}
      <ol className="index">{page.map(e => { const ti = tx.title(e), su = tx.summary(e); return <li key={e.id} className={lead?.id === e.id ? 'on' : ''}><a href={href(`topic/${e.id}`)} onPointerEnter={() => e.photos.hero && setFocus(e)}><span className="index-pic"><Cover e={e} sizes="260px" label={false} /></span><span className="index-t"><Tx txt={ti} as="b" />{ti.lang !== 'en' && ti.text !== e.title.en && <i lang="en">{e.title.en}</i>}<Tx txt={su} as="small" /></span></a></li>; })}</ol>
      <footer>{page[0] && <LangNote txt={tx.summary(page[0])} />}{nav}</footer>
    </div>
  </div>;
}
export { Rail, TopicTile };
