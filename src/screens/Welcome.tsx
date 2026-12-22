import { useState } from 'react';
import { useLang, useT, langName, htmlLang, CORE, type Lang } from '../data';
import { language } from '../i18n/packs';
import { getConfig } from '../core/store';
import { Backdrop, Icon } from '../ui/kit';
import { Mark, Wordmark } from '../ui/Logo';
import { LanguageSheet, useLanguages } from '../ui/Languages';
/** Welcome: a carved window in the background, the NEWA mark, and three large cards for the languages of the house,
 *  Nepal Bhasa first and largest. Each card greets in its own language. Below them one wide pill leads to every
 *  other language that is complete on this device, named in its own script. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const { setLang } = useLang(); const t = useT(); const all = useLanguages(); const others = all.filter(l => !CORE.includes(l.code)); const [open, setOpen] = useState<Lang | null>(null); const [sheet, setSheet] = useState(false);
  const leave = (l: Lang) => { setOpen(l); setTimeout(onDone, document.documentElement.dataset.motion === 'reduced' ? 60 : 850); };
  const pick = async (l: Lang) => { if (open) return; if (await setLang(l)) leave(l); };
  const def = getConfig().defaultLang;
  return <div className={`welcome ${open ? 'leaving' : ''} ${others.length ? 'has-more' : ''}`}><Backdrop name="welcome" />
    <div className="w-glow" aria-hidden />
    <header className="w-head"><Mark animate /><Wordmark /><p>Jyapu Samaj, Lalitpur <span lang="ne">· ज्यापु समाज, ललितपुर</span></p></header>
    <div className="windows" role="group" aria-label="भाषा · Language">{CORE.map((l, n) => <button key={l} style={{ ['--n' as string]: n }} className={`cwindow ${l === 'new' ? 'w-new' : ''} ${open === l ? 'open' : ''} ${def === l ? 'default' : ''}`} onClick={() => pick(l)} lang={htmlLang(l)}>
      <span className="cw-art" aria-hidden />
      <span className="cw-t"><em>{language(l).hello}</em><b>{langName(l)}</b><small lang="en">{language(l).en}</small></span>
      <span className="cw-go" aria-hidden><Icon name={open === l ? 'check' : 'next'} /></span></button>)}</div>
    {others.length > 0 && <button className="w-more" onClick={() => setSheet(true)} aria-haspopup="dialog" aria-label={t('otherLanguages')}><span className="w-globe"><Icon name="globe" /></span><span className="w-names">{others.slice(0, 6).map(l => <b key={l.code} lang={l.html} dir={l.dir}>{l.name}</b>)}</span>{others.length > 6 && <i>+{others.length - 6}</i>}<span className="w-arrow"><Icon name="next" /></span></button>}
    {sheet && <LanguageSheet onClose={() => setSheet(false)} onPick={leave} />}
  </div>;
}
