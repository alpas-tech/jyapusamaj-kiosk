import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRoute, go } from './router';
import { useT, useLang, langName, htmlLang, CORE } from './data';
import { LanguageSheet, useLanguages } from './ui/Languages';
import { getConfig, native, set, useSettings, useConfig, logError, shownTheme } from './core/store';
import { useSession, useHeartbeat } from './core/session';
import { useVolumeSync, stopAll } from './core/media';
import { quality } from './components/media';
import { Btn, Icon, Sheet } from './ui/kit';
import { Mark } from './ui/Logo';
import { Attract } from './screens/Attract';
import { Welcome } from './screens/Welcome';
import { Home } from './screens/Home';
import { Explore, CategoryScreen } from './screens/Explore';
import { TopicScreen } from './screens/Topic';
import { StoryPlayer } from './screens/Story';
import { StoriesScreen, WatchScreen, PhotosScreen, ListenScreen } from './screens/Galleries';
import { TimelineScreen, CalendarScreen, MapScreen } from './screens/TimePlace';
import { ArchitectureScreen, MusicScreen, FoodScreen, ClothingScreen } from './screens/Experiences';
import { LanguageScreen, ScriptScreen } from './screens/Letters';
import { PlayScreen, QuizScreen } from './screens/Play';
import { GuidesScreen, ConnectionsScreen, SearchScreen, CharactersScreen } from './screens/Discover';
import { AboutScreen, CreditsScreen } from './screens/About';
import { CollectionScreen, ObjectScreen } from './screens/Collection';

/** Nepal Bhasa, Nepali and English one tap away; in a pack language the pill holds Nepal Bhasa and the visitor's language, the rest are first in the chooser. */
export function LangSwitch() {
  const { lang, setLang } = useLang(); const t = useT(); const all = useLanguages(); const [open, setOpen] = useState(false); const more = all.length > CORE.length, other = !CORE.includes(lang);
  return <><div className="lang-switch" role="radiogroup" aria-label={t('chooseLanguage')}>{(other ? CORE.filter(l => l === 'new') : CORE).map(l => <button key={l} role="radio" aria-checked={lang === l} lang={htmlLang(l)} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{langName(l)}</button>)}
    {more && <button className={`lang-more ${other ? 'on' : ''}`} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={t('otherLanguages')}><Icon name="globe" />{other && <span lang={htmlLang(lang)}>{langName(lang)}</span>}</button>}</div>
    {open && <LanguageSheet onClose={() => setOpen(false)} />}</>;
}
export function VolumeControl() {
  const s = useSettings(); const t = useT(); const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, [open]);
  const step = (d: number) => set({ volume: Math.max(0, Math.min(100, s.volume + d)), muted: false });
  return <div className="vol" ref={ref}><Btn icon={s.muted || !s.volume ? 'mute' : 'volume'} kind="sill-b" aria-label={t('volume')} aria-expanded={open} onClick={() => setOpen(!open)} />
    {open && <div className="vol-pop"><Btn icon="plus" onClick={() => step(10)} aria-label={t('louder')} /><div className="vol-bar" role="meter" aria-label={t('volume')} aria-valuenow={s.muted ? 0 : s.volume} aria-valuemin={0} aria-valuemax={100}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={!s.muted && s.volume >= (10 - i) * 10 ? 'on' : ''} />)}</div><Btn icon="minus" onClick={() => step(-10)} aria-label={t('quieter')} /><Btn icon="mute" kind={s.muted ? 'on' : ''} onClick={() => set({ muted: !s.muted })} aria-label={t('mute')} aria-pressed={s.muted} /></div>}</div>;
}
export function AccessSheet({ onClose }: { onClose: () => void }) {
  const s = useSettings(); const t = useT();
  const Toggle = ({ k, icon, label }: { k: 'contrast' | 'reduced' | 'captions'; icon: string; label: string }) => <button className={`toggle ${s[k] ? 'on' : ''}`} role="switch" aria-checked={s[k]} onClick={() => set({ [k]: !s[k] })}><Icon name={icon} /><span>{label}</span><em>{s[k] ? t('on') : t('off')}</em></button>;
  return <Sheet title={t('accessibility')} onClose={onClose}><div className="access">
    <h3><Icon name="text" />{t('textSize')}</h3><div className="access-size" role="radiogroup">{[1, 1.15, 1.3].map((v, i) => <button key={v} role="radio" aria-checked={s.textScale === v} className={s.textScale === v ? 'on' : ''} onClick={() => set({ textScale: v })} style={{ fontSize: `${1.4 + i * .5}rem` }}>{t('textSample')}</button>)}</div>
    <Toggle k="contrast" icon="contrast" label={t('highContrast')} /><Toggle k="captions" icon="cc" label={t('captions')} /><Toggle k="reduced" icon="motion" label={t('reducedMotion')} />
    <h3><Icon name="contrast" />{t('appearance')}</h3><div className="seg access-theme" role="radiogroup">{THEMES.map(v => <button key={v.id} role="radio" aria-checked={s.theme === v.id} className={s.theme === v.id ? 'on' : ''} onClick={() => set({ theme: v.id })}><Icon name={v.icon} />{t(v.k)}</button>)}</div>
    <p className="muted">{t('accessNote')}</p></div></Sheet>;
}
/** Five-second press on the mark asks the native app for its PIN screen. The web page has no PIN, no admin
 *  screen and no way to unlock anything: without the native app this gesture does nothing but say so. */
function AdminMark() {
  const t = useT(); const id = useRef<number>(); const [note, setNote] = useState(false);
  const down = () => { id.current = window.setTimeout(() => { if (native()) native()!.requestAdmin(); else { setNote(true); setTimeout(() => setNote(false), 5000); } }, 5000); };
  const up = () => clearTimeout(id.current);
  return <button className="sill-mark" aria-label={t('home')} onClick={() => go('')} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={e => e.preventDefault()}><Mark />{note && <span className="sill-note">{t('adminNative')}</span>}</button>;
}
/** Sections of the museum. Every route belongs to one; the dock lights it and, where a section has several rooms,
 *  a slim row of tabs above the dock moves between them. Everything stays in the lower part of the screen, within reach. */
const SECTIONS: { id: string; icon: string; k: string; to: string; rooms: { to: string; k: string; icon: string }[] }[] = [
  { id: 'home', icon: 'home', k: 'home', to: '', rooms: [] },
  // the Jyapu Samaj Museum's own collection: the kiosk's main room, first after home
  { id: 'collection', icon: 'vessel', k: 'collection', to: 'collection', rooms: [] },
  { id: 'themes', icon: 'grid', k: 'explore', to: 'explore', rooms: [{ to: 'explore', k: 'explore', icon: 'grid' }, { to: 'architecture', k: 'architectureDoor', icon: 'temple' }, { to: 'music', k: 'musicDoor', icon: 'drum' }, { to: 'food', k: 'foodDoor', icon: 'bowl' }, { to: 'clothing', k: 'clothingDoor', icon: 'dress' }, { to: 'guides', k: 'guides', icon: 'guide' }] },
  { id: 'stories', icon: 'story', k: 'stories', to: 'stories', rooms: [{ to: 'stories', k: 'storyFilms', icon: 'story' }, { to: 'watch', k: 'watch', icon: 'film' }, { to: 'listen', k: 'listenDoor', icon: 'listen' }, { to: 'photos', k: 'photos', icon: 'photos' }] },
  { id: 'time', icon: 'calendar', k: 'timePlace', to: 'timeline', rooms: [{ to: 'timeline', k: 'timeline', icon: 'timeline' }, { to: 'calendar', k: 'calendar', icon: 'calendar' }, { to: 'map', k: 'map', icon: 'map' }] },
  { id: 'play', icon: 'puzzle', k: 'play_', to: 'play', rooms: [{ to: 'play', k: 'play_', icon: 'puzzle' }, { to: 'quiz', k: 'quiz', icon: 'quiz' }, { to: 'language', k: 'language', icon: 'sound' }, { to: 'script', k: 'scriptDoor', icon: 'pen' }] },
  { id: 'search', icon: 'search', k: 'search', to: 'search', rooms: [] },
];
const SECTION_OF: Record<string, string> = { '': 'home', home: 'home', collection: 'collection', explore: 'themes', category: 'themes', topic: 'themes', architecture: 'themes', music: 'themes', food: 'themes', clothing: 'themes', guides: 'themes', characters: 'themes', connections: 'themes',
  stories: 'stories', story: 'stories', watch: 'stories', listen: 'stories', photos: 'stories', timeline: 'time', calendar: 'time', map: 'time', play: 'play', quiz: 'play', language: 'play', script: 'play', search: 'search' };
function Rooms({ page }: { page?: string }) {
  const t = useT(); const sec = SECTIONS.find(s => s.id === SECTION_OF[page ?? '']);
  if (!sec || sec.rooms.length < 2 || !sec.rooms.some(r => r.to === page)) return null;
  return <nav className="rooms" aria-label={t(sec.k)}>{sec.rooms.map(r => <a key={r.to} href={`#/${r.to}`} className={r.to === page ? 'on' : ''} aria-current={r.to === page ? 'page' : undefined}><Icon name={r.icon} /><span>{t(r.k)}</span></a>)}</nav>;
}
const THEMES = [{ id: 'day', icon: 'sun', k: 'themeDay' }, { id: 'dusk', icon: 'moon', k: 'themeDusk' }, { id: 'auto', icon: 'autotheme', k: 'themeAuto' }] as const;
/** One tap between Day and Dusk; the shown theme decides, so 'auto' flips to the other fixed mode. */
function ThemeToggle() {
  const t = useT(); const s = useSettings(); const day = shownTheme(s.theme) === 'day';
  return <Btn icon={day ? 'moon' : 'sun'} kind="quiet dock-theme" onClick={() => set({ theme: day ? 'dusk' : 'day' })} aria-label={`${t('appearance')}: ${t(day ? 'themeDusk' : 'themeDay')}`} />;
}
function Dock({ page, onAccess, onEnd }: { page?: string; onAccess: () => void; onEnd: () => void }) {
  const t = useT(); const cur = SECTION_OF[page ?? ''];
  return <nav className="sill dock" aria-label={t('controls')}>
    <AdminMark />
    <Btn icon="back" kind="quiet dock-back" disabled={!page} onClick={() => history.length > 1 ? history.back() : go('')} aria-label={t('back')} />
    <div className="dock-nav">{SECTIONS.map(s => <a key={s.id} href={`#/${s.to}`} className={`dock-i ${cur === s.id ? 'on' : ''}`} aria-current={cur === s.id ? 'page' : undefined}><Icon name={s.icon} /><span>{t(s.k)}</span></a>)}</div>
    <span className="sill-gap" />
    <LangSwitch /><VolumeControl /><ThemeToggle />
    <Btn icon="access" kind="quiet" onClick={onAccess} aria-label={t('accessibility')} />
    <Btn icon="close" kind="dock-end" onClick={onEnd}>{t('finish')}</Btn>
  </nav>;
}
class Recover extends Component<{ children: ReactNode; k: string; fallback: (retry: () => void) => ReactNode }, { bad: boolean; k: string }> {
  state = { bad: false, k: this.props.k };
  static getDerivedStateFromError() { return { bad: true }; }
  static getDerivedStateFromProps(p: any, s: any) { return p.k !== s.k ? { bad: false, k: p.k } : null; }
  componentDidCatch(e: unknown) { stopAll(); logError('screen', e); }
  render() { return this.state.bad ? this.props.fallback(() => this.setState({ bad: false })) : this.props.children; }
}
const ErrorPanel = ({ retry }: { retry: () => void }) => { const t = useT(); return <div className="center-panel"><Mark /><h1>{t('errorTitle')}</h1><p>{t('errorText')}</p><div className="row"><Btn icon="replay" kind="primary" onClick={retry}>{t('tryAgain')}</Btn><Btn icon="home" to="">{t('home')}</Btn></div></div>; };

function screenFor(r: string[]): ReactNode {
  const [page, a, b] = r;
  switch (page) {
    case undefined: case 'home': return <Home />;
    case 'collection': return a ? <ObjectScreen n={a} /> : <CollectionScreen />;
    case 'explore': return <Explore />;
    case 'category': return <CategoryScreen id={a} sub={b} />;
    case 'topic': return <TopicScreen id={a} tab={b} />;
    case 'story': return <StoryPlayer id={a} />;
    case 'stories': return <StoriesScreen />;
    case 'watch': return <WatchScreen id={a} />;
    case 'photos': return <PhotosScreen cat={a} />;
    case 'listen': return <ListenScreen />;
    case 'timeline': return <TimelineScreen />;
    case 'calendar': return <CalendarScreen month={a} />;
    case 'map': return <MapScreen which={a} />;
    case 'architecture': return <ArchitectureScreen id={a} />;
    case 'music': return <MusicScreen id={a} />;
    case 'food': return <FoodScreen id={a} />;
    case 'clothing': return <ClothingScreen id={a} />;
    case 'language': return <LanguageScreen />;
    case 'script': return <ScriptScreen />;
    case 'play': return <PlayScreen game={a} />;
    case 'quiz': return <QuizScreen entityId={a} />;
    case 'guides': return <GuidesScreen who={a} />;
    case 'connections': return <ConnectionsScreen id={a} />;
    case 'search': return <SearchScreen q={a} />;
    case 'about': return <AboutScreen />;
    case 'credits': return <CreditsScreen tab={a} />;
    case 'characters': return <CharactersScreen />;
    default: return <NotFound />;
  }
}
export const NotFound = () => { const t = useT(); return <div className="center-panel"><Mark /><h1>{t('notFound')}</h1><Btn icon="home" kind="primary" to="">{t('home')}</Btn></div>; };
const IMMERSIVE = new Set(['story']);
type Phase = 'attract' | 'welcome' | 'visit';
export default function App() {
  const r = useRoute(); const { setLang } = useLang(); const t = useT(); const cfg = useConfig();
  // A deep link (tests, bookmarks) opens its screen directly; otherwise the kiosk starts by attracting.
  const [phase, setPhase] = useState<Phase>(() => location.hash.replace(/^#\/?/, '') ? 'visit' : cfg.attract.enabled ? 'attract' : 'welcome');
  const [access, setAccess] = useState(false); const [confirmEnd, setConfirmEnd] = useState(false);
  const reset = useCallback(() => {
    void setLang(getConfig().defaultLang).then(ok => { if (!ok) void setLang('new'); }); setAccess(false); setConfirmEnd(false);
    try { sessionStorage.clear(); } catch { /* storage may be off */ }
    history.replaceState(null, '', '#/'); dispatchEvent(new HashChangeEvent('hashchange'));
    setPhase(getConfig().attract.enabled ? 'attract' : 'welcome');
  }, [setLang]);
  const session = useSession(phase !== 'attract', reset); useHeartbeat(); useVolumeSync();
  useEffect(() => { if (r.length && phase !== 'visit') setPhase('visit'); }, [r.join('/')]);
  useEffect(() => { void setLang(cfg.defaultLang); }, [cfg.defaultLang]);
  useEffect(() => { setAccess(false); }, [r.join('/')]);
  useEffect(() => { const f = (e: ErrorEvent) => logError('window', e.error ?? e.message), g = (e: PromiseRejectionEvent) => logError('promise', e.reason); addEventListener('error', f); addEventListener('unhandledrejection', g); return () => { removeEventListener('error', f); removeEventListener('unhandledrejection', g); }; }, []);
  useEffect(() => { document.documentElement.dataset.quality = quality(); }, []);
  const key = r.join('/');
  if (phase === 'attract') return <Attract onBegin={() => setPhase('welcome')} />;
  return <div className={`shell ${phase === 'visit' && IMMERSIVE.has(r[0]) ? 'immersive' : ''} ${phase}`}>
    <main key={phase === 'welcome' ? 'welcome' : r[0] === 'topic' ? `topic/${r[1]}` : ['music', 'food', 'clothing', 'architecture', 'map', 'calendar', 'watch', 'photos', 'credits'].includes(r[0]) ? r[0] : key} className={`screen s-${phase === 'welcome' ? 'welcome' : r[0] ?? 'home'}`}>
      <Recover k={key} fallback={retry => <ErrorPanel retry={retry} />}>{phase === 'welcome' ? <Welcome onDone={() => { setPhase('visit'); go(''); }} /> : screenFor(r)}</Recover>
    </main>
    {phase === 'visit' && !IMMERSIVE.has(r[0]) && <><Rooms page={r[0]} /><Dock page={r[0]} onAccess={() => setAccess(true)} onEnd={() => setConfirmEnd(true)} /></>}
    {access && <AccessSheet onClose={() => setAccess(false)} />}
    {confirmEnd && <Sheet title={t('finishTitle')} onClose={() => setConfirmEnd(false)} className="sheet-sm"><p>{t('finishText')}</p><div className="row"><Btn icon="back" onClick={() => setConfirmEnd(false)}>{t('keepExploring')}</Btn><Btn icon="check" kind="primary" onClick={session.end}>{t('finish')}</Btn></div></Sheet>}
    {session.left !== null && <div className="warn" role="alertdialog" aria-label={t('stillThere')}><div className="warn-ring" style={{ ['--p' as string]: session.left / session.total }}><b>{session.left}</b></div><h2>{t('stillThere')}</h2><p>{t('stillThereText')}</p><Btn icon="hand" kind="primary big" onClick={session.stay}>{t('keepExploring')}</Btn></div>}
  </div>;
}
