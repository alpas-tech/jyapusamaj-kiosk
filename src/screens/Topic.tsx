import { useMemo, useState, type ReactNode } from 'react';
import { useData, useT, useText } from '../data';
import { Backdrop, Btn, Cover, Credit, Icon, LangNote, Listen, LivingPhoto, Paged, Picture, Tx, TopicTile, Rail, htmlLang } from '../ui/kit';
import { Anatomy, Steps } from '../ui/Anatomy';
import { PhotoViewer, VideoStage, RecordingCard } from '../ui/Viewer';
import { say } from '../core/media';
import { url } from '../data';
import { go } from '../router';
import { NotFound } from '../App';
import type { Photo } from '../types';

export function TopicScreen({ id, tab }: { id: string; tab?: string }) {
  const { byId, catById, k } = useData(); const t = useT(); const tx = useText(); const e = byId.get(id);
  const [pic, setPic] = useState(0); const [view, setView] = useState<number | null>(null); const [vid, setVid] = useState<number | null>(null);
  const pics = useMemo(() => e ? [...new Map([e.photos.hero, ...e.photos.gallery, ...e.photos.scenes].filter(Boolean).map(p => [p!.id, p!])).values()] as Photo[] : [], [e]);
  if (!e) return <NotFound />;
  const c = catById.get(e.category)!; const ti = tx.title(e), su = tx.summary(e), voice = tx.voice(e.voice); const newLead = e.i18n.new?.lead;
  const lg = tx.long(e); const P = ({ h, x, ne }: { h?: string; x: string | null; ne?: string | null }) => x ? <>{h && <h3>{t(h)}</h3>}<Tx txt={ne ? tx.or(x, ne) : tx.more(x)} as="p" /></> : null;
  const L = ({ h, x }: { h: string; x: string[] }) => x.length ? <section className="keep"><h3>{t(h)}</h3><ul>{x.map((s, i) => <li key={i}><Tx txt={tx.more(s)} /></li>)}</ul></section> : null;
  const tl = e.timeline; const terms = e.nepalBhasa;
  const vocab = (term: string | null, rom: string) => k.vocab.find(v => v.entityId === e.id && v.romanized === rom && v.term === term)?.voice;
  const chapters: { id: string; label: string; icon: string; body: ReactNode; wide?: boolean }[] = [
    { id: 'overview', label: 'overview', icon: 'info', body: <><Tx txt={su} as="p" className="lead" />{newLead && su.lang !== 'new' && <p lang="new">{newLead}</p>}<P x={e.description} ne={lg?.description} />
      {e.facts.length > 0 && <section className="fact keep"><h3>{t('facts')}</h3><Tx txt={tx.or(e.facts[0], lg?.fact)} as="p" /></section>}{e.audiences.child && <section className="keep kids"><h3>{t('forChildren')}</h3><Tx txt={tx.or(e.audiences.child, lg?.child)} as="p" /></section>}<P h="forVisitors" x={e.audiences.tourist} /></> },
    (e.history || tl.length) && { id: 'history', label: 'history', icon: 'timeline', body: <><P x={e.history} />{e.period && <P h="when" x={e.period} />}{tl.length > 0 && <ol className="mini-tl">{tl.map((x, i) => <li key={i} className="keep">{(() => { const ne = k.timeline.find(v => v.label === x.label && v.entityId === e.id)?.ne; return <><b>{tx.or(x.date, ne?.date).text}</b><Tx txt={tx.or(x.label, ne?.label)} /></>; })()}</li>)}</ol>}</> },
    (e.culturalSignificance || e.religiousSignificance || e.socialSignificance || e.symbolism.length) && { id: 'meaning', label: 'significance', icon: 'link', body: <><P h="culturalSignificance" x={e.culturalSignificance} ne={lg?.culturalSignificance} /><P h="religiousSignificance" x={e.religiousSignificance} /><P h="socialSignificance" x={e.socialSignificance} /><L h="symbolism" x={e.symbolism} /></> },
    (e.practices.length || e.traditions.length || e.regionalVariations.length) && { id: 'practice', label: 'practice', icon: 'hand', body: <><L h="practices" x={e.practices} /><L h="traditions" x={e.traditions} />{e.regionalVariations.length > 0 && <section><h3>{t('regionalVariations')}</h3>{e.regionalVariations.map((r, i) => <p key={i} className="keep"><Tx txt={tx.more(r.place)} as="b" /> — <Tx txt={tx.more(r.note)} /></p>)}</section>}<L h="where" x={e.geography} /><L h="communities" x={e.communities} />{e.audiences.advanced && <P h="deepDive" x={e.audiences.advanced} />}</> },
    e.process?.length && { id: 'steps', label: 'process', icon: 'steps', body: <Steps e={e} />, wide: true },
    e.hotspots.length && { id: 'anatomy', label: 'lookClosely', icon: 'search', body: <Anatomy e={e} />, wide: true },
    terms.length && { id: 'words', label: 'terms', icon: 'sound', body: <dl className="words">{terms.map((w, i) => { const v = vocab(w.term, w.romanized); return <div key={i} className="keep">{v && <Btn icon="volume" kind="quiet" onClick={() => say(url(v.audio))} aria-label={`${t('listen')}: ${w.romanized}`} />}<dt>{w.term && <b lang="new">{w.term}</b>}<i>{w.romanized}</i></dt><Tx txt={tx.or(w.meaning, k.vocab.find(v => v.meaning === w.meaning)?.meaningNe)} as="dd" /></div>; })}<p className="muted keep">{t('syntheticVoice')} · {t('statusUnverified')}</p></dl> },
    { id: 'related', label: 'related', icon: 'grid', body: <div className="rel">{e.connections.slice(0, 9).map(r => byId.get(r.id)).filter(Boolean).map(r => <TopicTile key={r!.id} e={r!} />)}{!e.connections.length && e.recommendations.slice(0, 6).map(r => byId.get(r.id)).filter(Boolean).map(r => <TopicTile key={r!.id} e={r!} />)}</div>, wide: true },
    { id: 'sources', label: 'sources', icon: 'source', body: <><p className="muted">{e.verification === 'corroborated' ? t('verified') : t('singleSource')} · {t('reviewPending')}</p><ol className="sources" lang="en">{e.sources.map(s => k.sources.find(x => x.id === s)).filter(Boolean).map(s => <li key={s!.id} className="keep"><b>{s!.title}</b>{s!.publisher && <span> {s!.publisher}</span>}{s!.url && <small>{s!.url}</small>}</li>)}</ol></> },
  ].filter(Boolean) as any;
  const cur = chapters.find(x => x.id === tab) ?? chapters[0]; const hero = pics[pic] ?? null; const media = e.videos.length + e.recordings.length;
  return <article className={`topic ${cur.wide ? 'topic-wide' : ''}`}>
    <div className="topic-env" key={hero?.id ?? 'none'}>{hero ? <LivingPhoto p={hero} playing={view === null && vid === null} /> : <><Backdrop name="explore" dim="blur" /><div className="topic-recon"><Cover e={e} eager /></div></>}</div><div className="topic-shade" />
    <header className="topic-head"><a className="eyebrow" href={`#/category/${c.id}`}><Icon name="back" />{tx.cat(c).text}</a><Tx txt={ti} as="h1" className={ti.text.length > (/[\u3000-\u9fff\uac00-\ud7af]/.test(ti.text) ? 16 : 30) ? 'long' : ''} />{ti.lang !== 'en' && ti.text !== e.title.en && <span className="alt" lang="en">{e.title.en}</span>}</header>
    <nav className="chapters" role="tablist">{chapters.map(x => <button key={x.id} role="tab" aria-selected={x.id === cur.id} className={x.id === cur.id ? 'on' : ''} onClick={() => { history.replaceState(null, '', `#/topic/${e.id}/${x.id}`); dispatchEvent(new HashChangeEvent('hashchange')); }}><Icon name={x.icon} /><span>{t(x.label)}</span></button>)}</nav>
    <section className="topic-panel" role="tabpanel" key={cur.id}>{cur.wide ? cur.body : <Paged id={`${e.id}${cur.id}`}>{cur.body}</Paged>}{!cur.wide && cur.id !== 'sources' && <LangNote txt={cur.id === 'overview' ? su : cur.id === 'words' ? tx.or('x', 'x') : cur.id === 'meaning' && e.culturalSignificance ? tx.or(e.culturalSignificance, lg?.culturalSignificance) : tx.more((cur.id === 'history' ? e.history ?? e.period : cur.id === 'practice' ? e.practices[0] ?? e.traditions[0] ?? e.regionalVariations[0]?.note : e.religiousSignificance ?? e.socialSignificance ?? e.symbolism[0]) ?? '')} />}</section>
    <aside className="topic-media">
      <Listen v={voice} />
      <div className="topic-acts">{e.storyId && <Btn icon="story" kind="primary" to={`story/${e.storyId}`}>{t('watchStory')}</Btn>}{e.quiz.length > 0 && <Btn icon="quiz" kind="glass" to={`quiz/${e.id}`}>{t('takeQuiz')}</Btn>}<Btn icon="link" kind="glass" to={`connections/${e.id}`} aria-label={t('connections')} /></div>
      {media > 0 && <div className="topic-av">{e.videos.map((v, i) => <button key={v.id} className="av" onClick={() => setVid(i)}><img src={url(v.poster)} alt="" /><span><Icon name="play" />{tx.more(v.title).text}</span></button>)}{e.recordings.map(r => <RecordingCard key={r.id} r={r} />)}</div>}
      {pics.length > 0 && <div className="thumbs">{pics.length > 1 && pics.slice(0, 5).map((p, i) => <button key={p.id} className={i === pic ? 'on' : ''} onClick={() => setPic(i)} aria-label={p.caption}><Picture p={p} sizes="160px" /></button>)}<Btn icon="expand" kind="glass" onClick={() => setView(pic)} aria-label={t('photos')} /></div>}
      {hero && <div className="topic-credit"><Tx txt={tx.or(hero.caption, hero.captionNe)} /><Credit p={hero} animated /></div>}
    </aside>
    {view !== null && <PhotoViewer list={pics.map(p => ({ p, e }))} start={view} onClose={() => setView(null)} />}
    {vid !== null && <VideoStage v={e.videos[vid]} onClose={() => setVid(null)} />}
  </article>;
}
export const topicGo = go; export { htmlLang, Rail };
