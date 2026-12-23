import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useData, useLang, useT, useText, langName } from '../data';
import { Btn, Cover, Credit, Icon, LangNote, ScanCode, Listen, LivingPhoto, Paged, Picture, Tx, TopicTile, Rail, htmlLang } from '../ui/kit';
import { Anatomy, Steps } from '../ui/Anatomy';
import { PhotoViewer, VideoStage, RecordingCard } from '../ui/Viewer';
import { say } from '../core/media';
import { url } from '../data';
import { go } from '../router';
import { NotFound } from '../App';
import type { Photo } from '../types';

/** A topic: a photograph card with the companion and the main actions beside a reading column
 *  (title, summary, one row of sections and one surface card that pages instead of scrolling). */
export function TopicScreen({ id, tab }: { id: string; tab?: string }) {
  const { byId, catById, k } = useData(); const t = useT(); const tx = useText(); const { lang } = useLang(); const e = byId.get(id);
  const [pic, setPic] = useState(0); const [view, setView] = useState<number | null>(null); const [vid, setVid] = useState<number | null>(null);
  const pics = useMemo(() => e ? [...new Map([e.photos.hero, ...e.photos.gallery, ...e.photos.scenes].filter(Boolean).map(p => [p!.id, p!])).values()] as Photo[] : [], [e]);
  // when the sections do not fit on one row (long languages), keep the open one in view
  const tabs = useRef<HTMLElement>(null);
  useEffect(() => { const n = tabs.current, b = n?.querySelector('.on'); if (n && b && n.scrollWidth > n.clientWidth + 2) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [id, tab]);
  if (!e) return <NotFound />;
  const c = catById.get(e.category)!; const ti = tx.title(e), su = tx.summary(e), voice = tx.voice(e.voice); const newLead = e.i18n.new?.lead;
  const lg = tx.long(e); const P = ({ h, x, ne }: { h?: string; x: string | null; ne?: string | null }) => x ? <>{h && <h3>{t(h)}</h3>}<Tx txt={ne ? tx.or(x, ne) : tx.more(x)} as="p" /></> : null;
  const L = ({ h, x }: { h: string; x: string[] }) => x.length ? <section className="keep"><h3>{t(h)}</h3><ul>{x.map((s, i) => <li key={i}><Tx txt={tx.more(s)} /></li>)}</ul></section> : null;
  const tl = e.timeline; const terms = e.nepalBhasa;
  const vocab = (term: string | null, rom: string) => k.vocab.find(v => v.entityId === e.id && v.romanized === rom && v.term === term)?.voice;
  const chapters: { id: string; label: string; icon: string; body: ReactNode; wide?: boolean }[] = [
    // the summary stands in the header on every section, so the overview opens with the description
    { id: 'overview', label: 'overview', icon: 'info', body: <>{newLead && su.lang !== 'new' && <><p lang="new" className="lead">{newLead}</p><p className="langnote keep">{t('statusUnverified')}</p></>}{e.description ? <P x={e.description} ne={lg?.description} /> : <Tx txt={su} as="p" className="lead" />}
      {e.facts.length > 0 && <section className="fact keep"><h3>{t('facts')}</h3><Tx txt={tx.or(e.facts[0], lg?.fact)} as="p" /></section>}{e.audiences.child && <section className="keep kids"><h3>{t('forChildren')}</h3><Tx txt={tx.or(e.audiences.child, lg?.child)} as="p" /></section>}<P h="forVisitors" x={e.audiences.tourist} /></> },
    (e.history || tl.length) && { id: 'history', label: 'history', icon: 'timeline', body: <><P x={e.history} />{e.period && <P h="when" x={e.period} />}{tl.length > 0 && <ol className="mini-tl">{tl.map((x, i) => <li key={i} className="keep">{(() => { const ne = k.timeline.find(v => v.label === x.label && v.entityId === e.id)?.ne; return <><b>{tx.or(x.date, ne?.date).text}</b><Tx txt={tx.or(x.label, ne?.label)} /></>; })()}</li>)}</ol>}</> },
    (e.culturalSignificance || e.religiousSignificance || e.socialSignificance || e.symbolism.length) && { id: 'meaning', label: 'significance', icon: 'link', body: <><P h="culturalSignificance" x={e.culturalSignificance} ne={lg?.culturalSignificance} /><P h="religiousSignificance" x={e.religiousSignificance} /><P h="socialSignificance" x={e.socialSignificance} /><L h="symbolism" x={e.symbolism} /></> },
    (e.practices.length || e.traditions.length || e.regionalVariations.length) && { id: 'practice', label: 'practice', icon: 'hand', body: <><L h="practices" x={e.practices} /><L h="traditions" x={e.traditions} />{e.regionalVariations.length > 0 && <section><h3>{t('regionalVariations')}</h3>{e.regionalVariations.map((r, i) => <p key={i} className="keep"><Tx txt={tx.more(r.place)} as="b" /> — <Tx txt={tx.more(r.note)} /></p>)}</section>}<L h="where" x={e.geography} /><L h="communities" x={e.communities} />{e.audiences.advanced && <P h="deepDive" x={e.audiences.advanced} />}</> },
    e.process?.length && { id: 'steps', label: 'process', icon: 'steps', body: <Steps e={e} />, wide: true },
    e.hotspots.length && { id: 'anatomy', label: 'lookClosely', icon: 'search', body: <Anatomy e={e} />, wide: true },
    terms.length && { id: 'words', label: 'terms', icon: 'sound', body: <dl className="words">{terms.map((w, i) => { const v = vocab(w.term, w.romanized); return <div key={i} className="keep">{v && <Btn icon="volume" kind="quiet" onClick={() => say(url(v.audio))} aria-label={`${t('listen')}: ${w.romanized}`} />}<dt>{w.term && <b lang="new">{w.term}</b>}<i>{w.romanized}</i></dt><Tx txt={tx.or(w.meaning, k.vocab.find(v => v.meaning === w.meaning)?.meaningNe)} as="dd" /></div>; })}<p className="muted keep">{t('syntheticVoice')} · {t('statusUnverified')}</p></dl> },
    { id: 'related', label: 'related', icon: 'grid', body: <div className="rel" data-stagger>{e.connections.slice(0, 9).map(r => byId.get(r.id)).filter(Boolean).map(r => <TopicTile key={r!.id} e={r!} />)}{!e.connections.length && e.recommendations.slice(0, 6).map(r => byId.get(r.id)).filter(Boolean).map(r => <TopicTile key={r!.id} e={r!} />)}</div>, wide: true },
    { id: 'sources', label: 'sources', icon: 'source', body: <><p className="muted">{e.verification === 'corroborated' ? t('verified') : t('singleSource')} · {t('reviewPending')}</p><p className="src-hint"><Icon name="phone" />{t('scanNote')}</p><ol className="sources" lang="en">{e.sources.map(s => k.sources.find(x => x.id === s)).filter(Boolean).map(s => <li key={s!.id} className="keep src-card"><div><b>{s!.title}</b>{s!.publisher && <span>{s!.publisher}</span>}{s!.url && <small dir="ltr">{s!.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 70)}</small>}</div><ScanCode qr={s!.qr} url={s!.url} title={s!.title} small />{lang !== 'en' && s!.alt?.[lang] && <div className="src-alt"><ScanCode qr={s!.alt[lang].qr} url={s!.alt[lang].url} title={s!.alt[lang].title} small /><small lang={htmlLang(lang)}>Wikipedia · {langName(lang)}</small></div>}</li>)}</ol></> },
  ].filter(Boolean) as any;
  const cur = chapters.find(x => x.id === tab) ?? chapters[0]; const hero = pics[pic] ?? null;
  // One discreet provenance line per section: language shown, and whether it is a draft or awaits review.
  const noteTxt = cur.wide || cur.id === 'sources' ? null : cur.id === 'overview' ? (e.description ? tx.or(e.description, lg?.description) : su) : cur.id === 'words' ? tx.or('x', 'x') : cur.id === 'meaning' && e.culturalSignificance ? tx.or(e.culturalSignificance, lg?.culturalSignificance)
    : tx.more((cur.id === 'history' ? e.history ?? e.period : cur.id === 'practice' ? e.practices[0] ?? e.traditions[0] ?? e.regionalVariations[0]?.note : e.religiousSignificance ?? e.socialSignificance ?? e.symbolism[0]) ?? '');
  const note = noteTxt && !(noteTxt.lang === lang && (noteTxt.status === 'source' || noteTxt.status === 'reviewed')) ? noteTxt : null;
  const long = ti.text.length > (/[\u3000-\u9fff\uac00-\ud7af]/.test(ti.text) ? 16 : 30);
  const open = (x: string) => { history.replaceState(null, '', `#/topic/${e.id}/${x}`); dispatchEvent(new HashChangeEvent('hashchange')); };
  return <article className={`topic ${cur.wide ? 'topic-wide' : ''}`}>
    {hero && <div className="tp-glow" aria-hidden="true" key={`g${hero.id}`}><img src={url(hero.webp?.small ?? hero.small)} alt="" /></div>}
    <div className={`tp-photo ${hero ? '' : 'tp-drawn'}`}>
      <div className="tp-pic" key={hero?.id ?? 'none'}>{hero ? <LivingPhoto p={hero} playing={view === null && vid === null} /> : <><img className="tp-drawn-bg" src={url(e.illustration)} alt="" draggable={false} /><Cover e={e} eager /></>}</div>
      <div className="tp-shade" />
      {pics.length > 0 && <div className="tp-thumbs">{pics.length > 1 && pics.slice(0, 5).map((p, i) => <button key={p.id} className={i === pic ? 'on' : ''} aria-pressed={i === pic} onClick={() => setPic(i)} aria-label={p.caption}><Picture p={p} sizes="160px" /></button>)}<Btn icon="expand" kind="glass" onClick={() => setView(pic)} aria-label={t('photos')} /></div>}
      <div className="tp-foot">
        {hero && <p className="tp-cap" key={`c${hero.id}`}><Tx txt={tx.or(hero.caption, hero.captionNe)} /><Credit p={hero} animated /></p>}
        {(e.videos.length > 0 || e.recordings.length > 0) && <div className="tp-av">{e.videos.map((v, i) => <button key={v.id} className="av" onClick={() => setVid(i)}><img src={url(v.poster)} alt="" /><span><Icon name="play" />{tx.more(v.title).text}</span></button>)}{e.recordings.map(r => <RecordingCard key={r.id} r={r} />)}</div>}
        <Listen v={voice} />
        {e.storyId && <Btn icon="story" kind="primary" className="tp-story" to={`story/${e.storyId}`}>{t('watchStory')}</Btn>}
      </div>
    </div>
    <div className="tp-main">
      <header className="tp-head" key={e.id}>
        <div className="tp-top"><a className="eyebrow tp-crumb" href={`#/category/${c.id}`}><Icon name="back" />{tx.cat(c).text}</a>
          <div className="tp-acts">{e.quiz.length > 0 && <Btn icon="quiz" to={`quiz/${e.id}`}>{t('takeQuiz')}</Btn>}<Btn icon="link" to={`connections/${e.id}`}>{t('connections')}</Btn></div></div>
        <Tx txt={ti} as="h1" className={long ? 'long' : ''} />{ti.lang !== 'en' && ti.text !== e.title.en && <span className="alt" lang="en">{e.title.en}</span>}
        <Tx txt={su} as="p" className="tp-sum" />{su.lang !== lang || su.status === 'sourced-unverified' || su.status === 'draft' ? <p className="tp-sum-note"><LangNote txt={su} /></p> : null}
      </header>
      <nav className="tp-tabs" role="tablist" key={`t${e.id}`} ref={tabs}>{chapters.map(x => <button key={x.id} role="tab" aria-selected={x.id === cur.id} className={x.id === cur.id ? 'on' : ''} onClick={() => open(x.id)}><Icon name={x.icon} /><span>{t(x.label)}</span></button>)}</nav>
      <section className={`tp-card tp-${cur.id}`} role="tabpanel" key={cur.id}>
        <div className="tp-body">{cur.wide ? cur.body : <Paged id={`${e.id}${cur.id}`}>{cur.body}</Paged>}</div>
        {note && <p className="tp-note"><Icon name="info" /><LangNote txt={note} /></p>}
      </section>
    </div>
    {view !== null && <PhotoViewer list={pics.map(p => ({ p, e }))} start={view} onClose={() => setView(null)} />}
    {vid !== null && <VideoStage v={e.videos[vid]} onClose={() => setVid(null)} />}
  </article>;
}
export const topicGo = go; export { htmlLang, Rail };
