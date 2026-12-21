import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Knowledge, Entity, Story, Category, SearchDoc, Voice, Lang, QuizQ } from './types';
import { key, language, loadPack, type Pack, type PackInfo } from './i18n/packs';
import { logError } from './core/store';
export type { Lang } from './types';

/** Asset URLs in the bundle may be site-absolute; make them relative so the kiosk runs from any path. */
export const url = (p: string) => p.replace(/^\//, '');

interface Ctx {
  k: Knowledge; byId: Map<string, Entity>; storyById: Map<string, Story>; catById: Map<string, Category>;
  search: SearchDoc[]; ui: Record<Lang, Record<string, string>>; packs: PackInfo[];
}
const DataCtx = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Ctx | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const get = (f: string) => fetch(f).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
    Promise.all([get('data/knowledge.json'), get('data/search-index.json'), get('data/ui.json'), get('data/packs/index.json').catch(() => ({ packs: [] }))])
      .then(([kk, idx, ui, pk]: any[]) => { const k = kk as Knowledge; const all = new URLSearchParams(location.search).get('packs') === 'all'; setState({
        k, search: (idx as { docs: SearchDoc[] }).docs, ui: { new: {}, ...ui },
        // Only complete languages are offered. ?packs=all is for testers: the kiosk application never opens that address.
        packs: (pk.packs as PackInfo[]).filter(p => p.offered || all),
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
// Nepal Bhasa is the default. Content falls back Nepal Bhasa → Nepali → English (packs: → English), and every
// fallback is shown to the visitor (see <LangNote/>): nothing is ever presented as a language it is not.
export const DEFAULT_LANG: Lang = 'new';
export const CORE: Lang[] = ['new', 'ne', 'en'];
export const fallback = (l: Lang): Lang[] => [l, ...language(l).fallback];
export const langName = (l: Lang) => language(l).name;
export const htmlLang = (l: Lang) => language(l).html;

const LangCtx = createContext<{ lang: Lang; pack: Pack | null; loading: Lang | null; setLang: (l: Lang) => Promise<boolean> }>({ lang: DEFAULT_LANG, pack: null, loading: null, setLang: async () => false });
export function LangProvider({ children }: { children: ReactNode }) {
  const { packs } = useData(); const [st, setSt] = useState<{ lang: Lang; pack: Pack | null }>({ lang: DEFAULT_LANG, pack: null }); const [loading, setLoading] = useState<Lang | null>(null);
  const want = useRef<Lang>(DEFAULT_LANG); const last = useRef<Pack | null>(null); // the last pack stays in memory, never more than one
  const setLang = useCallback(async (l: Lang) => {
    want.current = l;
    if (CORE.includes(l)) { setLoading(null); setSt({ lang: l, pack: null }); return true; }
    const info = packs.find(p => p.code === l); if (!info) return false;
    try {
      if (last.current?.lang !== l) { setLoading(l); last.current = await loadPack(info); }
      if (want.current === l) { setSt({ lang: l, pack: last.current }); setLoading(null); }
      return true;
    } catch (e) { logError('language-pack', e); if (want.current === l) setLoading(null); return false; }
  }, [packs]);
  useEffect(() => { const r = document.documentElement, x = language(st.lang); r.lang = x.html; r.dir = x.dir; r.dataset.script = x.script; }, [st.lang]);
  return <LangCtx.Provider value={useMemo(() => ({ ...st, loading, setLang }), [st, loading, setLang])}>{children}</LangCtx.Provider>;
}
export const useLang = () => useContext(LangCtx);

/** Text with the language it is actually in, and its review status. */
export interface Txt { text: string; lang: Lang; status: 'source' | 'draft' | 'sourced-unverified' | 'reviewed' }
const status = (l: Lang): Txt['status'] => l === 'en' ? 'source' : l === 'new' ? 'sourced-unverified' : 'draft';
export function pick(lang: Lang, v: Partial<Record<Lang, string | null | undefined>>, pack?: Pack | null): Txt {
  if (pack && v.en) { const s = pack.t[key(v.en)]; if (s) return { text: s, lang: pack.lang, status: pack.review === 'reviewed' ? 'reviewed' : 'draft' }; }
  for (const l of fallback(lang)) { const s = v[l]; if (s) return { text: s, lang: l, status: status(l) }; }
  return { text: v.en ?? '', lang: 'en', status: 'source' };
}

/** UI string with fallback. Nepal Bhasa interface strings come from translatewiki/MediaWiki where available. */
export function useT() {
  const { ui } = useData(); const { lang, pack } = useLang();
  return (key: string) => { if (pack?.ui[key]) return pack.ui[key]; for (const l of fallback(lang)) { const s = ui[l]?.[key]; if (s) return s; } return ui.en[key] || key; };
}
/** Entity / category / story text pickers. */
export function useText() {
  const { lang, pack } = useLang(); const { k } = useData(); const p = (v: Partial<Record<Lang, string | null | undefined>>) => pick(lang, v, pack);
  return {
    lang,
    title: (e: Entity) => p({ new: e.i18n.new?.title ?? e.title.new, ne: e.i18n.ne?.title ?? e.title.ne, en: e.title.en }),
    summary: (e: Entity) => p({ new: e.i18n.new?.lead, ne: e.i18n.ne?.summary, en: e.summary }),
    /** Longer Nepali drafts, used for Nepali and as the visible fallback for Nepal Bhasa. */
    long: (e: Entity) => lang === 'ne' || lang === 'new' ? e.i18n.ne?.long ?? null : null,
    /** English source text with its Nepali draft, when there is one. */
    or: (en: string, ne?: string | null) => p({ ne, en }),
    /** Any other published English sentence: its translation is looked up by the sentence itself. */
    more: (en: string) => p({ ne: k.texts?.[en], en }),
    cat: (c: Category) => p({ new: c.title.new, ne: c.i18n?.ne?.title ?? c.title.ne, en: c.title.en }),
    blurb: (c: Category) => p({ ne: c.i18n?.ne?.blurb, en: c.blurb }),
    sub: (c: Category, s: string) => p({ ne: c.i18n?.neSubcategories?.[s], en: s }),
    story: (s: Story) => p({ ne: s.i18n?.ne?.title, en: s.title }),
    heading: (sc: Story['scenes'][number]) => p({ ne: sc.i18n?.ne?.heading, en: sc.heading }),
    narration: (sc: Story['scenes'][number]) => p({ ne: sc.i18n?.ne?.narration, en: sc.narration }),
    /** The scene text in one given language: subtitles must match the voice that is actually playing. */
    narrationIn: (sc: Story['scenes'][number], l: Lang) => (pack?.lang === l && pack.t[key(sc.narration)]) || (l === 'ne' && sc.i18n?.ne?.narration) || sc.narration,
    question: (q: QuizQ) => { const n = q.i18n?.ne; return { q: p({ ne: n?.q, en: q.q }), options: q.options.map((o, i) => p({ ne: n?.options[i], en: o })), explain: p({ ne: n?.explain, en: q.explain }) }; },
    /** Narration in the visitor's language, or the first fallback, always labelled with its real language. Packs name clips by the English clip id. */
    voice: (v: Partial<Record<Lang, Voice>> | undefined): (Voice & { lang: Lang }) | null => {
      const id = pack && v?.en?.audio.replace(/^.*\/|\.\w+$/g, ''); const own = id && pack!.voice[id]; if (own) return { ...own, label: 'synthetic-voice', lang: pack!.lang };
      for (const l of fallback(lang)) if (v?.[l]) return { ...v[l]!, lang: l }; return null;
    },
    /** Extra search text of a pack: readings such as pinyin or kana. */
    find: (en: string) => pack?.find?.[key(en)] ?? '',
  };
}
/** Legacy helper kept for screens that only need a title string. */
export function useTitle() {
  const { lang } = useLang();
  return (t: { en: string; ne: string | null; new?: string | null }) => pick(lang, t).text;
}
