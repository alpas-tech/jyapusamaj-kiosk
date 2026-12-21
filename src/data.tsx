import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import type { Knowledge, Entity, Story, Category, SearchDoc, Voice, Lang } from './types';
export type { Lang } from './types';

/** Asset URLs in the bundle may be site-absolute; make them relative so the kiosk runs from any path. */
export const url = (p: string) => p.replace(/^\//, '');

interface Ctx {
  k: Knowledge; byId: Map<string, Entity>; storyById: Map<string, Story>; catById: Map<string, Category>;
  search: SearchDoc[]; ui: Record<Lang, Record<string, string>>;
}
const DataCtx = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Ctx | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    Promise.all(['data/knowledge.json', 'data/search-index.json', 'data/ui.json'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); })))
      .then(([kk, idx, ui]: any[]) => { const k = kk as Knowledge; setState({
        k, search: (idx as { docs: SearchDoc[] }).docs, ui: { new: {}, ...ui },
        byId: new Map(k.entities.map(e => [e.id, e])),
        storyById: new Map(k.stories.map(s => [s.id, s])),
        catById: new Map(k.categories.map(c => [c.id, c])),
      }); })
      .catch(e => setErr(String(e)));
  }, []);
  if (err) return <div className="boot boot-error">Content could not be loaded. Run <code>npm run pipeline</code>.<br /><small>{err}</small></div>;
  if (!state) return <div className="boot"><div className="boot-mark" /></div>;
  return <DataCtx.Provider value={state}>{children}</DataCtx.Provider>;
}
export const useData = () => useContext(DataCtx)!;

// ---- language -------------------------------------------------------------------------------------------
// Nepal Bhasa is the default. Content falls back Nepal Bhasa → Nepali → English, and every fallback is shown
// to the visitor (see <LangNote/>): nothing is ever presented as Nepal Bhasa unless it is sourced Nepal Bhasa.
export const DEFAULT_LANG: Lang = 'new';
export const FALLBACK: Record<Lang, Lang[]> = { new: ['new', 'ne', 'en'], ne: ['ne', 'en'], en: ['en'] };
export const LANG_NAME: Record<Lang, string> = { new: 'नेपाल भाषा', ne: 'नेपाली', en: 'English' };
export const HTML_LANG: Record<Lang, string> = { new: 'new', ne: 'ne', en: 'en' };

const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: DEFAULT_LANG, setLang: () => {} });
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  useEffect(() => { document.documentElement.lang = HTML_LANG[lang]; }, [lang]);
  return <LangCtx.Provider value={useMemo(() => ({ lang, setLang }), [lang])}>{children}</LangCtx.Provider>;
}
export const useLang = () => useContext(LangCtx);

/** Text with the language it is actually in, and its review status. */
export interface Txt { text: string; lang: Lang; status: 'source' | 'draft' | 'sourced-unverified' }
const status = (l: Lang): Txt['status'] => l === 'en' ? 'source' : l === 'ne' ? 'draft' : 'sourced-unverified';
export function pick(lang: Lang, v: Partial<Record<Lang, string | null | undefined>>): Txt {
  for (const l of FALLBACK[lang]) { const s = v[l]; if (s) return { text: s, lang: l, status: status(l) }; }
  return { text: v.en ?? '', lang: 'en', status: 'source' };
}

/** UI string with fallback. Nepal Bhasa interface strings come from translatewiki/MediaWiki where available. */
export function useT() {
  const { ui } = useData(); const { lang } = useLang();
  return (key: string) => { for (const l of FALLBACK[lang]) { const s = ui[l]?.[key]; if (s) return s; } return ui.en[key] || key; };
}
/** Entity / category / story text pickers. */
export function useText() {
  const { lang } = useLang(); const { k } = useData();
  return {
    lang,
    title: (e: Entity) => pick(lang, { new: e.i18n.new?.title ?? e.title.new, ne: e.i18n.ne?.title ?? e.title.ne, en: e.title.en }),
    summary: (e: Entity) => pick(lang, { new: e.i18n.new?.lead, ne: e.i18n.ne?.summary, en: e.summary }),
    /** Longer Nepali drafts, used for Nepali and as the visible fallback for Nepal Bhasa. */
    long: (e: Entity) => lang === 'en' ? null : e.i18n.ne?.long ?? null,
    /** English source text with its Nepali draft, when there is one. */
    or: (en: string, ne?: string | null) => pick(lang, { ne, en }),
    /** Any other published English sentence: its Nepali draft is looked up by the sentence itself. */
    more: (en: string) => pick(lang, { ne: k.texts?.[en], en }),
    cat: (c: Category) => pick(lang, { new: c.title.new, ne: c.i18n?.ne?.title ?? c.title.ne, en: c.title.en }),
    blurb: (c: Category) => pick(lang, { ne: c.i18n?.ne?.blurb, en: c.blurb }),
    sub: (c: Category, s: string) => pick(lang, { ne: c.i18n?.neSubcategories?.[s], en: s }),
    story: (s: Story) => pick(lang, { ne: s.i18n?.ne?.title, en: s.title }),
    heading: (sc: Story['scenes'][number]) => pick(lang, { ne: sc.i18n?.ne?.heading, en: sc.heading }),
    narration: (sc: Story['scenes'][number]) => pick(lang, { ne: sc.i18n?.ne?.narration, en: sc.narration }),
    voice: (v: Partial<Record<Lang, Voice>> | undefined) => { for (const l of FALLBACK[lang]) if (v?.[l]) return { ...v[l]!, lang: l }; return null; },
  };
}
/** Legacy helper kept for screens that only need a title string. */
export function useTitle() {
  const { lang } = useLang();
  return (t: { en: string; ne: string | null; new?: string | null }) => pick(lang, t).text;
}
