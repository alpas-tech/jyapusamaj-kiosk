import { useEffect, useRef, useState } from 'react';
import { useRoute, go, href } from './router';
import { useLang, useT, DEFAULT_LANG, LANG_NAME } from './data';
import type { Lang } from './types';
import { Home } from './screens/Home';
import { CategoryScreen } from './screens/Category';
import { TopicScreen } from './screens/Topic';
import { StoryPlayer } from './screens/Story';
import { TimelineScreen } from './screens/Timeline';
import { QuizScreen } from './screens/Quiz';
import { SearchScreen } from './screens/Search';
import { LanguageLab } from './screens/Language';
import { ConnectionsScreen } from './screens/Connections';
import { AboutScreen } from './screens/About';
import { StoriesScreen } from './screens/Stories';
import { CharactersScreen } from './screens/Characters';
import { Icon } from './components/media';

const IDLE_MS = 150_000; // kiosk: return to the welcome screen after inactivity

export function LangSwitch({ dark = true }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`lang ${dark ? '' : 'lang-light'}`} role="radiogroup" aria-label="Language">
      {(['new', 'ne', 'en'] as Lang[]).map(l => (
        <button key={l} role="radio" aria-checked={lang === l} className={lang === l ? 'on' : ''} onClick={() => setLang(l)} lang={l}>{LANG_NAME[l]}</button>
      ))}
    </div>
  );
}

export default function App() {
  const r = useRoute();
  const t = useT();
  const { lang, setLang } = useLang();
  const [attract, setAttract] = useState(true);
  const timer = useRef<number>();
  useEffect(() => {
    const reset = () => {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { document.querySelectorAll('audio,video').forEach(m => (m as HTMLMediaElement).pause()); setAttract(true); setLang(DEFAULT_LANG); go(''); }, IDLE_MS);
    };
    ['pointerdown', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, reset, { passive: true }));
    reset();
    return () => ['pointerdown', 'keydown', 'scroll'].forEach(ev => removeEventListener(ev, reset));
  }, []);
  useEffect(() => { if (r.length) setAttract(false); }, [r.join('/')]);

  const [page, a, b] = r;
  let screen;
  switch (page) {
    case undefined: screen = <Home attract={attract} onBegin={() => setAttract(false)} />; break;
    case 'category': screen = <CategoryScreen id={a} />; break;
    case 'topic': screen = <TopicScreen id={a} tab={b} />; break;
    case 'story': screen = <StoryPlayer id={a} />; break;
    case 'stories': screen = <StoriesScreen />; break;
    case 'timeline': screen = <TimelineScreen />; break;
    case 'quiz': screen = <QuizScreen entityId={a} />; break;
    case 'search': screen = <SearchScreen q={a} />; break;
    case 'language': screen = <LanguageLab />; break;
    case 'connections': screen = <ConnectionsScreen id={a} />; break;
    case 'about': screen = <AboutScreen />; break;
    case 'characters': screen = <CharactersScreen />; break;
    default: screen = <Home attract={false} onBegin={() => {}} />;
  }
  const nav: [string, string][] = [['', 'home'], ['stories', 'stories'], ['timeline', 'timeline'], ['connections', 'connections'], ['language', 'language'], ['quiz', 'quiz']];
  const isStory = page === 'story';
  const bare = (attract && !page) || isStory;
  return (
    <div className={`app ${isStory ? 'app-immersive' : ''}`}>
      {!bare && (
        <header className="topbar">
          <a className="brand" href={href('')}>
            <span className="brand-mark" aria-hidden />
            <span><strong>{t('appTitle')}</strong><small>{t('appSubtitle')}</small></span>
          </a>
          <nav>{nav.map(([p, k]) => <a key={k} href={href(p)} className={(page ?? '') === p ? 'on' : ''}>{t(k)}</a>)}
            <a href={href('search')} className={page === 'search' ? 'on icon-only' : 'icon-only'} aria-label={t('search')}><Icon name="search" /></a></nav>
          <LangSwitch />
        </header>
      )}
      <main key={r.join('/')} className="screen">{screen}</main>
      {!bare && <footer className="foot"><a href={href('about')}>{t('about')}</a><span>{lang === 'new' && <span className="langnote ln-sourced-unverified">{t('uiFallbackNew')}</span>}{t('reviewPending')}</span></footer>}
    </div>
  );
}
