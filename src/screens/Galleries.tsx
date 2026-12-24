import { useEffect, useMemo, useState } from 'react';
import { fallback, useData, useT, useText, url, langName } from '../data';
import { Btn, Chips, Cover, Icon, LangNote, Listen, Picture, Rail, ScreenHead, Tx, mmss, usePages } from '../ui/kit';
import { PhotoViewer, RecordingCard, VideoStage } from '../ui/Viewer';
import { href, useRoute, go } from '../router';
import type { Entity, Photo } from '../types';

const useCats = (ids: string[]) => { const { catById, k } = useData(); const tx = useText(); const t = useT(); return [{ id: null as string | null, label: t('allThemes') as any }, ...k.categories.filter(c => ids.includes(c.id)).map(c => ({ id: c.id as string | null, label: <Tx txt={tx.cat(catById.get(c.id)!)} /> }))]; };
/** Story films: one tall rounded card per story, browsed sideways. */
export function StoriesScreen() {
  const { k, byId } = useData(); const t = useT(); const tx = useText(); const [, a] = useRoute(); const [cat, setCat] = useState<string | null>(a ?? null);
  const cats = useCats([...new Set(k.stories.map(s => s.category))]); const list = k.stories.filter(s => !cat || s.category === cat);
  return <div className="stories"><ScreenHead title={<>{t('storyFilms')} <small>{list.length}</small></>} /><Chips items={cats} on={cat} set={setCat} />
    <Rail className="scrolls" resetKey={cat ?? ''}><div className="scroll-row" data-stagger key={cat ?? ''}>{list.map((s, i) => { const e = byId.get(s.entityId)!; const d = s.scenes.reduce((n, x) => n + (tx.voice(x.voice)?.duration ?? 0), 0); const ti = tx.story(s); return <a key={s.id} href={href(`story/${s.id}`)} className="scroll" style={i < 12 ? { ['--i' as string]: i } : undefined}><Cover e={e} sizes="420px" /><span><Icon name="play" /><Tx txt={ti} as="b" /><small>{mmss(d)} · {s.scenes.length} {t('scenes')}</small></span></a>; })}</div></Rail>
    <footer className="foot">{list[0] && <LangNote txt={tx.story(list[0])} />}</footer></div>;
}
/** Cinema: real footage first, then the kiosk's own story films, clearly separated. */
export function WatchScreen({ id }: { id?: string }) {
  const { k, storyById, byId } = useData(); const t = useT(); const tx = useText();
  const vids = useMemo(() => [...new Map(k.entities.flatMap(e => e.videos).map(v => [v.id, v])).values()], [k]); const films = k.stories.filter(s => s.films.new || s.films.ne || s.films.en); const { page, nav } = usePages(films, 8, '', 8);
  const v = vids.find(x => x.id === id); const s = id ? storyById.get(id) : undefined; const fl = s && fallback(tx.lang).find(l => s.films[l]);
  // A rendered film exists only for some languages; elsewhere the story player is the film, in the visitor's own narration and subtitles.
  useEffect(() => { if (s && !s.films[tx.lang]) location.replace(`#/story/${s.id}`); }, [s, tx.lang]);
  const close = () => go('watch');
  return <div className="watch"><ScreenHead title={t('watch')} />
    <section className="watch-real" data-stagger><header><h2>{t('authenticFootage')} <small>{vids.length}</small></h2></header>{vids.map(x => <a key={x.id} className="screenpic" href={href(`watch/${x.id}`)}><img src={url(x.poster)} alt="" /><span><Icon name="play" /><b>{tx.more(x.title).text}</b><small>{mmss(x.duration)} · {x.creator} · {tx.more(x.place).text}</small></span></a>)}<p className="muted">{t('watchNote')}</p></section>
    <section className="watch-films"><header><h2>{t('storyFilms')} <small>{films.length}</small></h2>{nav}</header><div className="film-grid" data-stagger key={page[0]?.id}>{page.map(f => <a key={f.id} className="film" href={href(f.films[tx.lang] ? `watch/${f.id}` : `story/${f.id}`)}><Cover e={byId.get(f.entityId)!} sizes="460px" label={false} /><span><Icon name="play" /><Tx txt={tx.story(f)} as="b" /></span></a>)}</div></section>
    {v && <VideoStage v={v} onClose={close} />}{s && fl && <VideoStage films={{ title: tx.story(s).text, file: s.films[fl]!.file, subtitles: s.films[fl]!.subtitles, lang: fl }} onClose={close} />}</div>;
}
/** Two justified rows of photographs, browsed sideways like a wall in a gallery. */
export function PhotosScreen({ cat: c0 }: { cat?: string }) {
  const { k } = useData(); const t = useT(); const [cat, setCat] = useState<string | null>(c0 ?? null); const [open, setOpen] = useState<number | null>(null);
  const all = useMemo(() => { const m = new Map<string, { p: Photo; e: Entity }>(); for (const e of k.entities) for (const p of [e.photos.hero, ...e.photos.gallery, ...e.photos.scenes]) if (p && !m.has(p.id)) m.set(p.id, { p, e }); return [...m.values()]; }, [k]);
  const cats = useCats([...new Set(all.map(x => x.e.category))]); const list = all.filter(x => !cat || x.e.category === cat); const { page, nav, offset } = usePages(list, 24, cat ?? '', 24);
  const rows = useMemo(() => { const r: { x: typeof page[number]; n: number }[][] = [[], []]; const w = [0, 0]; page.forEach((x, n) => { const i = w[0] <= w[1] ? 0 : 1; r[i].push({ x, n }); w[i] += x.p.w / x.p.h; }); return r; }, [page]);
  return <div className="photos"><ScreenHead title={<>{t('photos')} <small>{list.length}</small></>}>{nav}</ScreenHead><Chips items={cats} on={cat} set={setCat} />
    <Rail className="photo-wall" resetKey={`${cat}${offset}`}><div className="pw" key={`${cat}${offset}`}>{rows.map((r, i) => <div key={i} className="pw-row" data-stagger>{r.map(({ x, n }) => <button key={x.p.id} style={{ aspectRatio: `${x.p.w} / ${x.p.h}` }} onClick={() => setOpen(offset + n)} aria-label={x.p.caption}><Picture p={x.p} sizes="500px" /></button>)}</div>)}</div></Rail>
    {open !== null && <PhotoViewer list={list} start={open} onClose={() => setOpen(null)} />}</div>;
}
/** Listening room: documented field recordings, then narrated topics with their narrator. */
export function ListenScreen() {
  const { k } = useData(); const t = useT(); const tx = useText(); const recs = useMemo(() => [...new Map(k.entities.flatMap(e => e.recordings).map(r => [r.id, r])).values()], [k]);
  const voiced = k.entities.filter(e => tx.voice(e.voice)?.lang === tx.lang); const base = voiced.length >= 6 ? voiced : k.entities.filter(e => tx.voice(e.voice)); const [cat, setCat] = useState<string | null>(null);
  const cats = useCats([...new Set(base.map(e => e.category))]); const list = base.filter(e => !cat || e.category === cat); const { page, nav } = usePages(list, 8, `${cat}${tx.lang}`); const [sel, setSel] = useState<string | null>(null); const cur = list.find(e => e.id === sel) ?? page[0]; const v = cur && tx.voice(cur.voice);
  return <div className="listenroom s-listen"><ScreenHead title={<>{t('listenDoor')} <small>{list.length}</small></>}><span className="lr-lang"><Icon name="globe" />{langName(v?.lang ?? tx.lang)}</span></ScreenHead>
    <section className="lr-now">{cur && <><span className="lr-pic" key={cur.id}><Cover e={cur} sizes="560px" /></span><Tx txt={tx.title(cur)} as="h2" /><Listen key={cur.id} v={v} big /><Btn icon="info" kind="quiet" to={`topic/${cur.id}`}>{t('readMore')}</Btn></>}</section>
    <section className="lr-list"><Chips items={cats} on={cat} set={setCat} /><ol data-stagger key={`${cat}${page[0]?.id}`}>{page.map(e => <li key={e.id}><button className={cur?.id === e.id ? 'on' : ''} onClick={() => setSel(e.id)}><Icon name="listen" /><Tx txt={tx.title(e)} as="b" /><small>{mmss(tx.voice(e.voice)!.duration)}</small></button></li>)}</ol>{nav}</section>
    <section className="lr-field"><h2><Icon name="listen" />{t('fieldRecordings')}</h2>{recs.map(r => <RecordingCard key={r.id} r={r} big />)}<p className="muted">{t('recordingsNote')}</p></section></div>;
}
