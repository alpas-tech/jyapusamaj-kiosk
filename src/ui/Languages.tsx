import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CORE, useData, useLang, useT } from '../data';
import { LANGUAGES, type Language } from '../i18n/packs';
import { fold } from '../i18n/keyboards';
import type { Lang } from '../types';
import { Btn, Icon, Sheet, usePages } from './kit';
import { Keyboard } from './Keyboard';

/** Every language that is complete on this device, Nepal Bhasa first. */
export function useLanguages(): Language[] {
  const { packs } = useData(); return useMemo(() => LANGUAGES.filter(l => CORE.includes(l.code) || packs.some(p => p.code === l.code)), [packs]);
}
/** Language chooser: own names in their own script, large cards, grouped by region, paged, and searchable by own or English name. */
export function LanguageSheet({ onClose, onPick }: { onClose: () => void; onPick?: (l: Lang) => void }) {
  const all = useLanguages(); const { lang, setLang, loading } = useLang(); const t = useT();
  const [g, setG] = useState<string | null>(null); const [find, setFind] = useState(false); const [q, setQ] = useState(''); const [bad, setBad] = useState<Lang | null>(null);
  const groups = [...new Set(all.map(l => l.group))]; const w = fold(q.trim());
  const list = all.filter(l => w ? fold(`${l.name} ${l.en}`).includes(w) : !g || l.group === g); const { page, nav } = usePages(list, find ? 4 : 8, `${g}${q}${find}`, 4);
  const choose = async (l: Lang) => { setBad(null); if (await setLang(l)) { onPick?.(l); onClose(); } else setBad(l); };
  return createPortal(<Sheet title={t('chooseLanguage')} onClose={onClose} className="sheet-lang">
    <div className="lang-tools">{find ? <div className="find-q"><Icon name="search" /><input inputMode="none" value={q} onChange={e => setQ(e.target.value)} placeholder={t('languageSearch')} aria-label={t('languageSearch')} /></div>
      : <div className="chips"><button className={!g ? 'on' : ''} onClick={() => setG(null)}>{t('allLanguages')}</button>{groups.length > 1 && groups.map(x => <button key={x} className={g === x ? 'on' : ''} onClick={() => setG(x)}>{t(`region_${x}`)}</button>)}</div>}
      <Btn icon={find ? 'close' : 'search'} kind="quiet" onClick={() => { setFind(!find); setQ(''); }} aria-label={t('languageSearch')} aria-pressed={find} /></div>
    <div className="lang-grid" data-stagger role="radiogroup" aria-label={t('chooseLanguage')}>{page.map(l => <button key={l.code} role="radio" aria-checked={lang === l.code} className={`lcard ${lang === l.code ? 'on' : ''} ${l.code === 'new' ? 'first' : ''}`} onClick={() => choose(l.code)} disabled={loading === l.code}>
      <em lang={l.html} dir={l.dir}>{l.hello}</em><b lang={l.html} dir={l.dir}>{l.name}</b><small lang="en" dir="ltr">{loading === l.code ? '…' : l.en}</small></button>)}{!list.length && <p className="lede">{t('noResults')}</p>}</div>
    {bad && <p className="lang-bad" role="alert">{t('languageFailed')}</p>}
    {find ? <Keyboard value={q} onChange={setQ} latin /> : nav}
  </Sheet>, document.body);
}
