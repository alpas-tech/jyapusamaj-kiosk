import { useState } from 'react';
import { url } from '../data';
import { useData, useT, useTitle, useLang, useText, LANG_NAME } from '../data';
import { href } from '../router';
import { Illustration, ProcessSteps, TopicCard, VerifyBadge, Empty } from '../components/ui';
import { LivingPhoto, Picture, Credit, LangNote, Tx, Icon, Narration, Recordings, Videos } from '../components/media';
import type { Entity, Photo } from '../types';

const TABS = ['overview', 'history', 'practice', 'terms', 'related', 'sources'] as const;
type Tab = typeof TABS[number];
type Audience = 'tourist' | 'child' | 'advanced';

export function TopicScreen({ id, tab: tabParam }: { id: string; tab?: string }) {
  const { byId, catById } = useData(); const t = useT(); const tx = useText(); const { lang } = useLang();
  const e = byId.get(id);
  const [tab, setTab] = useState<Tab>((TABS as readonly string[]).includes(tabParam ?? '') ? tabParam as Tab : 'overview');
  const [aud, setAud] = useState<Audience>('tourist');
  if (!e) return <div className="pad"><h2>{t('noResults')}</h2><a href={href('')}>{t('back')}</a></div>;
  const cat = catById.get(e.category);
  const tabs = TABS.filter(x => x !== 'terms' || e.nepalBhasa.length > 0);
  const tt = tx.title(e); const sm = tx.summary(e); const ct = cat ? tx.cat(cat) : null;
  const photos = [e.photos.hero, ...e.photos.gallery, ...e.photos.scenes].filter((p, i, a): p is Photo => !!p && a.findIndex(x => x?.id === p.id) === i);
  const others = (['new', 'ne', 'en'] as const).map(l => ({ l, v: l === 'en' ? e.title.en : l === 'ne' ? (e.i18n.ne?.title ?? e.title.ne) : (e.i18n.new?.title ?? e.title.new) })).filter(x => x.v && x.l !== tt.lang);
  return (
    <div className="topic">
      <section className={`topic-hero ${e.photos.hero ? '' : 'no-photo'}`}>
        {e.photos.hero ? <LivingPhoto p={e.photos.hero} seed={2} className="topic-hero-photo" /> : <img className="topic-hero-recon" src={url(e.illustration)} alt="" />}
        <div className="topic-hero-copy">
          <div className="crumbs"><a href={href('')}>{t('home')}</a> / <a href={href(`category/${e.category}`)}>{ct?.text}</a></div>
          <Tx txt={tt} as="h1" />
          <div className="names">
            {others.map(x => <span key={x.l} lang={x.l}>{x.v} <small>{LANG_NAME[x.l]}</small></span>)}
            {e.altNames.length > 0 && <span className="alt">{e.altNames.join(' · ')}</span>}
          </div>
          <LangNote txt={tt} />
        </div>
        <div className="topic-hero-credit">{e.photos.hero ? <><span>{e.photos.hero.caption}</span><Credit p={e.photos.hero} animated={!!e.photos.hero.depth} /></> : <span className="recon">{t('reconstruction')}</span>}</div>
      </section>
      <div className="topic-grid">
        <article className="topic-body">
          <div className="summary-block">
            <Tx txt={sm} as="p" className="topic-summary" />
            <LangNote txt={sm} />
            {sm.lang === 'new' && e.i18n.new?.article && <small className="src-note">{t('sources')}: {e.i18n.new.article} · CC BY-SA 4.0</small>}
          </div>
          <div className="badges"><VerifyBadge e={e} /><span className="badge badge-review">{t('reviewPending')}</span></div>
          <div className="audience" role="tablist">
            {(['tourist', 'child', 'advanced'] as Audience[]).filter(a => a !== 'advanced' || e.audiences.advanced).map(a => (
              <button key={a} role="tab" aria-selected={aud === a} className={aud === a ? 'on' : ''} onClick={() => setAud(a)}>
                {a === 'tourist' ? t('forVisitors') : a === 'child' ? t('forChildren') : t('deepDive')}
              </button>))}
          </div>
          <p className={`audience-text aud-${aud}`} lang="en">{e.audiences[aud]}</p>
          <div className="tabs" role="tablist">{tabs.map(x => <button key={x} role="tab" aria-selected={tab === x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{t(x === 'related' ? 'related' : x)}</button>)}</div>
          {lang !== 'en' && <LangNote txt={{ lang: 'en', status: 'source' }} />}
          <div className="tab-panel" lang="en">
            {tab === 'overview' && <Overview e={e} />}
            {tab === 'history' && <HistoryTab e={e} />}
            {tab === 'practice' && <PracticeTab e={e} />}
            {tab === 'terms' && <TermsTab e={e} />}
            {tab === 'related' && <RelatedTab e={e} />}
            {tab === 'sources' && <SourcesTab e={e} />}
          </div>
        </article>
        <aside className="topic-media">
          <Narration v={tx.voice(e.voice)} lang={lang} />
          <div className="topic-actions">
            {e.storyId && <a className="btn primary" href={href(`story/${e.storyId}`)}><Icon name="play" />{t('watchStory')}</a>}
            {e.quiz.length > 0 && <a className="btn" href={href(`quiz/${e.id}`)}><Icon name="quiz" />{t('takeQuiz')}</a>}
            <a className="btn" href={href(`connections/${e.id}`)}><Icon name="link" />{t('connections')}</a>
          </div>
          {photos.length > 1 && <section className="gallery"><h3>{t('gallery')}</h3><div className="gallery-grid">
            {photos.map(p => <figure key={p.id}><Picture p={p} sizes="(min-width: 1400px) 260px, 40vw" /><figcaption>{p.caption}<Credit p={p} /></figcaption></figure>)}</div></section>}
          <Videos list={e.videos} />
          <Recordings list={e.recordings} />
          <Illustration e={e} />
        </aside>
      </div>
    </div>
  );
}

const List = ({ items }: { items: string[] }) => items.length ? <ul className="bullets">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <Empty />;
const Para = ({ text }: { text: string | null }) => text ? <>{text.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</> : <Empty />;

function Overview({ e }: { e: Entity }) {
  const t = useT();
  return <>
    <Para text={e.description} />
    <dl className="facts-row">
      <div><dt>{t('where')}</dt><dd>{e.geography.join(' · ') || '—'}</dd></div>
      <div><dt>{t('when')}</dt><dd>{e.period ?? '—'}</dd></div>
      <div><dt>{t('communities')}</dt><dd>{e.communities.join(' · ') || '—'}</dd></div>
    </dl>
    {e.facts.length > 0 && <div className="didyouknow"><h3>{t('facts')}</h3><ul>{e.facts.map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
  </>;
}
function HistoryTab({ e }: { e: Entity }) {
  const t = useT();
  return <>
    <h3>{t('history')}</h3><Para text={e.history} />
    {e.timeline.length > 0 && <ol className="mini-timeline">{e.timeline.map((x, i) => <li key={i}><b>{x.date}</b><span>{x.label}</span></li>)}</ol>}
    <h3>{t('culturalSignificance')}</h3><Para text={e.culturalSignificance} />
    {e.religiousSignificance && <><h3>{t('religiousSignificance')}</h3><Para text={e.religiousSignificance} /></>}
    {e.socialSignificance && <><h3>{t('socialSignificance')}</h3><Para text={e.socialSignificance} /></>}
    {e.symbolism.length > 0 && <><h3>{t('symbolism')}</h3><List items={e.symbolism} /></>}
  </>;
}
function PracticeTab({ e }: { e: Entity }) {
  const t = useT();
  return <>
    <ProcessSteps e={e} />
    {e.traditions.length > 0 && <><h3>{t('traditions')}</h3><List items={e.traditions} /></>}
    {e.practices.length > 0 && <><h3>{t('practices')}</h3><List items={e.practices} /></>}
    {e.regionalVariations.length > 0 && <><h3>{t('regionalVariations')}</h3>
      <table className="compare"><tbody>{e.regionalVariations.map((v, i) => <tr key={i}><th>{v.place}</th><td>{v.note}</td></tr>)}</tbody></table></>}
    {!e.process?.length && !e.traditions.length && !e.practices.length && !e.regionalVariations.length && <Empty />}
  </>;
}
function TermsTab({ e }: { e: Entity }) {
  const t = useT();
  return <div className="term-grid">{e.nepalBhasa.map((x, i) => (
    <div key={i} className="term">
      {x.term && <div className="term-dev" lang="new">{x.term}</div>}
      <div className="term-rom">{x.romanized}</div>
      <div className="term-mean"><small>{t('meaning')}</small> {x.meaning}</div>
    </div>))}</div>;
}
function RelatedTab({ e }: { e: Entity }) {
  const { byId } = useData(); const t = useT();
  const conn = e.connections.map(c => ({ c, x: byId.get(c.id) })).filter(v => v.x);
  const shown = new Set(conn.map(v => v.c.id));
  const rec = e.recommendations.filter(r => !shown.has(r.id)).map(r => ({ r, x: byId.get(r.id) })).filter(v => v.x);
  return <>
    {conn.length ? <div className="card-grid sm">{conn.map(({ c, x }) => <TopicCard key={c.id} e={x!} size="sm" why={c.relation} />)}</div> : <Empty />}
    {rec.length > 0 && <><h3>{t('youMightLike')}</h3><div className="card-grid sm">{rec.map(({ r, x }) => <TopicCard key={r.id} e={x!} size="sm" why={r.why} />)}</div></>}
  </>;
}
function SourcesTab({ e }: { e: Entity }) {
  const { k } = useData(); const t = useT();
  const src = e.sources.map(id => k.sources.find(s => s.id === id)).filter(Boolean);
  return <>
    <p className="muted">Research confidence: <b>{e.confidence}</b> · verification: <b>{e.verification}</b> · content version {e.version}</p>
    <ol className="sources">{src.map(s => <li key={s!.id}>
      <b>{s!.title}</b>{s!.publisher && <> — {s!.publisher}</>} <span className={`rel rel-${s!.reliability}`}>{s!.type}</span>
      {s!.url && <div className="src-url">{s!.url}</div>}{s!.accessed && <small>{t('accessed')} {s!.accessed}</small>}
    </li>)}</ol>
  </>;
}
