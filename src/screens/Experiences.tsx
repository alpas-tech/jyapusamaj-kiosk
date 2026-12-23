// Four themed rooms. Each has its own way of moving through its objects; all share the same quiet cards.
import { useState } from 'react';
import { useData, useT, useText, url } from '../data';
import { Btn, Cover, Credit, Icon, LangNote, Listen, LivingPhoto, Picture, Rail, ScreenHead, Tx } from '../ui/kit';
import { Anatomy, Steps } from '../ui/Anatomy';
import { RecordingCard, VideoStage } from '../ui/Viewer';
import type { Entity, VideoClip } from '../types';
import featured from '../../content/experience/featured.json';
const swap = (p: string) => { history.replaceState(null, '', '#/' + p); dispatchEvent(new HashChangeEvent('hashchange')); };
const Title = ({ e }: { e: Entity }) => { const tx = useText(); const ti = tx.title(e); return <><Tx txt={ti} as="h1" />{ti.lang !== 'en' && ti.text !== e.title.en && <span className="alt" lang="en">{e.title.en}</span>}</>; };

/** Architecture: the building in light, and the same building as a drawing you can read. */
export function ArchitectureScreen({ id }: { id?: string }) {
  const { k } = useData(); const t = useT(); const tx = useText(); const list = k.entities.filter(e => (e.category === 'architecture' || e.category === 'heritage-sites') && e.hotspots.length); const e = list.find(x => x.id === id) ?? list.find(x => x.id === 'newar-pagoda-architecture') ?? list[0]; const [mode, setMode] = useState<'photo' | 'draw'>('draw');
  return <div className="arch">
    <section className={`arch-stage ${mode}`} key={e.id + mode}>{mode === 'draw' ? <Anatomy e={e} /> : e.photos.hero ? <><LivingPhoto p={e.photos.hero} playing /><span className="arch-credit"><Credit p={e.photos.hero} animated /></span></> : <Cover e={e} />}</section>
    <aside className="arch-side" key={e.id}><Title e={e} /><div className="seg"><button className={mode === 'draw' ? 'on' : ''} aria-pressed={mode === 'draw'} onClick={() => setMode('draw')}>{t('drawing')}</button><button className={mode === 'photo' ? 'on' : ''} aria-pressed={mode === 'photo'} onClick={() => setMode('photo')} disabled={!e.photos.hero}>{t('photograph')}</button></div>
      <Tx txt={tx.summary(e)} as="p" className="clip" /><LangNote txt={tx.summary(e)} /><div className="room-end"><Listen v={tx.voice(e.voice)} /><Btn icon="next" kind="primary" to={`topic/${e.id}`}>{t('enter')}</Btn></div></aside>
    <Rail className="arch-rail"><div className="plinths">{list.map(x => <button key={x.id} className={x.id === e.id ? 'on' : ''} aria-pressed={x.id === e.id} onClick={() => swap(`architecture/${x.id}`)}><Cover e={x} sizes="240px" label={false} /><Tx txt={tx.title(x)} /></button>)}</div></Rail></div>;
}
/** Music: the instrument in a photograph card. Only documented recordings are played; nothing is imitated. */
export function MusicScreen({ id }: { id?: string }) {
  const { k } = useData(); const t = useT(); const tx = useText(); const list = [...k.entities.filter(e => e.category === 'instruments'), ...k.entities.filter(e => e.category === 'music')]; const e = list.find(x => x.id === id) ?? list.find(x => x.id === 'dhime') ?? list[0]; const [vid, setVid] = useState<VideoClip | null>(null);
  const tradition = k.entities.find(x => x.id === featured.musicTradition); const vids = e.videos; const rec = e.recordings; const allVids = tradition?.videos ?? []; const photo = e.photos.hero; const none = !rec.length && !vids.length;
  return <div className="music"><section className="music-main" key={e.id}>
    <div className={`music-obj ${photo ? '' : 'drawn'}`}>{photo ? <><Picture p={photo} eager /><span className="music-credit"><Credit p={photo} /></span></> : <><img src={url(e.illustration)} alt={e.visual.caption} /><small className="credit music-credit">{t('reconstruction')}</small></>}</div>
    <div className="music-text"><Title e={e} /><Tx txt={tx.summary(e)} as="p" className="clip" /><LangNote txt={tx.summary(e)} /><Listen v={tx.voice(e.voice)} />
      {rec.map(r => <RecordingCard key={r.id} r={r} />)}{vids.map(v => <button key={v.id} className="av" onClick={() => setVid(v)}><img src={url(v.poster)} alt="" /><span><Icon name="play" />{tx.more(v.title).text}</span></button>)}
      {none && <p className="norec"><Icon name="sound" /><span>{t('noRecording')}</span></p>}
      <div className="row"><Btn icon="next" kind="primary" to={`topic/${e.id}`}>{t('enter')}</Btn>{none && allVids[0] && <Btn icon="film" onClick={() => setVid(allVids[0])}>{t('hearMusic')}</Btn>}</div></div></section>
    <Rail className="music-rail"><div className="instr">{list.map(x => <button key={x.id} className={x.id === e.id ? 'on' : ''} aria-pressed={x.id === e.id} onClick={() => swap(`music/${x.id}`)}><span><Cover e={x} sizes="200px" label={false} /></span><Tx txt={tx.title(x)} /></button>)}</div></Rail>{vid && <VideoStage v={vid} onClose={() => setVid(null)} />}</div>;
}
/** Food: dishes laid out as plates. Pick a dish, then cook it step by step. */
export function FoodScreen({ id }: { id?: string }) {
  const { k } = useData(); const t = useT(); const tx = useText(); const list = k.entities.filter(e => e.category === 'food'); const e = list.find(x => x.id === id); const [cook, setCook] = useState(false);
  return <div className={`food ${e ? 'has' : ''}`}><div className="table"><ScreenHead title={t('foodDoor')} lede={e ? undefined : t('foodLede')} /><Rail><div className="dishes">{list.map(x => <button key={x.id} className={`dish ${x.id === e?.id ? 'on' : ''}`} aria-pressed={x.id === e?.id} onClick={() => { setCook(false); swap(`food/${x.id}`); }}><span className="plate"><Cover e={x} sizes="300px" label={false} /></span><Tx txt={tx.title(x)} as="b" /></button>)}</div></Rail></div>
    {e && <section className={`recipe ${cook && e.process?.length ? 'cooking' : ''}`} key={e.id}>{cook && e.process?.length ? <><div className="recipe-top"><Btn icon="back" kind="quiet" onClick={() => setCook(false)} aria-label={t('back')} /><Title e={e} /></div><Steps e={e} /></>
      : <><span className="recipe-pic"><Cover e={e} /><Btn icon="close" kind="glass" className="recipe-x" onClick={() => swap('food')} aria-label={t('close')} />{e.photos.hero && <span className="recipe-credit"><Credit p={e.photos.hero} /></span>}</span>
        <div className="recipe-body"><Title e={e} /><Tx txt={tx.summary(e)} as="p" className="clip" /><LangNote txt={tx.summary(e)} /><Listen v={tx.voice(e.voice)} /><div className="row">{e.process?.length ? <Btn icon="steps" kind="primary" onClick={() => setCook(true)}>{t('seeSteps')}</Btn> : null}<Btn icon="next" kind={e.process?.length ? '' : 'primary'} to={`topic/${e.id}`}>{t('enter')}</Btn></div></div></>}</section>}</div>;
}
/** Clothing: a wardrobe of tall panels; the open panel shows how the garment is worn. */
export function ClothingScreen({ id }: { id?: string }) {
  const { k } = useData(); const t = useT(); const tx = useText(); const list = k.entities.filter(e => e.category === 'clothing').sort((a, b) => +!!b.photos.hero - +!!a.photos.hero); const [pg, setPg] = useState(0); const per = 6; const i0 = list.findIndex(e => e.id === id); const p = id && i0 >= 0 ? Math.floor(i0 / per) : pg; const shown = list.slice(p * per, p * per + per); const cur = list.find(e => e.id === id) ?? shown[0]; const [how, setHow] = useState(false); const n = Math.ceil(list.length / per);
  const turn = (d: number) => { const q = Math.max(0, Math.min(n - 1, p + d)); setPg(q); setHow(false); swap(`clothing/${list[q * per].id}`); };
  return <div className="wardrobe"><ScreenHead title={t('clothingDoor')}>{n > 1 && <div className="pager"><Btn icon="prev" kind="quiet" disabled={!p} onClick={() => turn(-1)} aria-label={t('previous')} /><span className="pager-n" dir="ltr">{p + 1} / {n}</span><Btn icon="next" kind="quiet" disabled={p >= n - 1} onClick={() => turn(1)} aria-label={t('next')} /></div>}</ScreenHead>
    <div className="panels" data-stagger key={p}>{shown.map(e => { const on = e.id === cur.id; return <section key={e.id} className={`panel ${on ? 'on' : ''}`} onClick={() => { if (!on) { setHow(false); swap(`clothing/${e.id}`); } }}><button className="panel-b" aria-expanded={on} tabIndex={on ? -1 : 0}><Cover e={e} eager /><Tx txt={tx.title(e)} as="b" /></button>
      {on && <div className={`panel-in ${how ? 'how' : ''}`}>{how ? (e.process?.length ? <Steps e={e} /> : <Anatomy e={e} />) : <><Title e={e} /><Tx txt={tx.summary(e)} as="p" className="clip" /><LangNote txt={tx.summary(e)} /><Listen v={tx.voice(e.voice)} /></>}<div className="row"><Btn icon={how ? 'back' : 'steps'} onClick={() => setHow(!how)}>{how ? t('back') : e.process?.length ? t('seeSteps') : t('lookClosely')}</Btn><Btn icon="next" kind="primary" to={`topic/${e.id}`}>{t('enter')}</Btn></div>{e.photos.hero && <Credit p={e.photos.hero} />}</div>}</section>; })}</div></div>;
}
