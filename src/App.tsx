import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRoute, go } from './router';
import { useT, useLang, langName, htmlLang, CORE } from './data';
import { LanguageSheet, useLanguages } from './ui/Languages';
import { getConfig, native, set, useSettings, useConfig, logError } from './core/store';
import { useSession, useHeartbeat } from './core/session';
import { useVolumeSync, stopAll } from './core/media';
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

export function LangSwitch() {
  const { lang, setLang } = useLang(); const t = useT(); const all = useLanguages(); const [open, setOpen] = useState(false); const more = all.length > CORE.length, other = !CORE.includes(lang);
  return <><div className="lang-switch" role="radiogroup" aria-label={t('chooseLanguage')}>{CORE.map(l => <button key={l} role="radio" aria-checked={lang === l} lang={htmlLang(l)} className={lang === l ? 'on' : ''} onClick={() => setLang(l)}>{langName(l)}</button>)}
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
/** The window sill: one fixed bar with the same controls on every screen, low enough to reach from a wheelchair. */
function Sill({ page, onAccess, onEnd }: { page?: string; onAccess: () => void; onEnd: () => void }) {
  const t = useT();
  return <nav className="sill" aria-label={t('controls')}>
    <AdminMark />
    <Btn icon="home" kind={`sill-b ${!page ? 'on' : ''}`} to="" aria-label={t('home')}>{t('home')}</Btn>
    <Btn icon="back" kind="sill-b" disabled={!page} onClick={() => history.length > 1 ? history.back() : go('')}>{t('back')}</Btn>
    <Btn icon="search" kind={`sill-b ${page === 'search' ? 'on' : ''}`} to="search" aria-label={t('search')}>{t('search')}</Btn>
    <span className="sill-gap" />
    <LangSwitch /><VolumeControl />
    <Btn icon="access" kind="sill-b" onClick={onAccess} aria-label={t('accessibility')} />
    <Btn icon="close" kind="sill-b" onClick={onEnd}>{t('finish')}</Btn>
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
  const key = r.join('/');
  if (phase === 'attract') return <Attract onBegin={() => setPhase('welcome')} />;
  return <div className={`shell ${phase === 'visit' && IMMERSIVE.has(r[0]) ? 'immersive' : ''} ${phase}`}>
    <main key={phase === 'welcome' ? 'welcome' : r[0] === 'topic' ? `topic/${r[1]}` : ['music', 'food', 'clothing', 'architecture', 'map', 'calendar', 'watch', 'photos', 'credits'].includes(r[0]) ? r[0] : key} className={`screen s-${phase === 'welcome' ? 'welcome' : r[0] ?? 'home'}`}>
      <Recover k={key} fallback={retry => <ErrorPanel retry={retry} />}>{phase === 'welcome' ? <Welcome onDone={() => { setPhase('visit'); go(''); }} /> : screenFor(r)}</Recover>
    </main>
    {phase === 'visit' && !IMMERSIVE.has(r[0]) && <Sill page={r[0]} onAccess={() => setAccess(true)} onEnd={() => setConfirmEnd(true)} />}
    {access && <AccessSheet onClose={() => setAccess(false)} />}
    {confirmEnd && <Sheet title={t('finishTitle')} onClose={() => setConfirmEnd(false)} className="sheet-sm"><p>{t('finishText')}</p><div className="row"><Btn icon="back" onClick={() => setConfirmEnd(false)}>{t('keepExploring')}</Btn><Btn icon="check" kind="primary" onClick={session.end}>{t('finish')}</Btn></div></Sheet>}
    {session.left !== null && <div className="warn" role="alertdialog" aria-label={t('stillThere')}><div className="warn-ring" style={{ ['--p' as string]: session.left / session.total }}><b>{session.left}</b></div><h2>{t('stillThere')}</h2><p>{t('stillThereText')}</p><Btn icon="hand" kind="primary big" onClick={session.stay}>{t('keepExploring')}</Btn></div>}
  </div>;
}
