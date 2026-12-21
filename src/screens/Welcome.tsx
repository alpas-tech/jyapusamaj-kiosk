import { useState } from 'react';
import { useLang, LANG_NAME, HTML_LANG, type Lang } from '../data';
import { getConfig } from '../core/store';
import { Backdrop } from '../ui/kit';
import { Mark, Wordmark } from '../ui/Logo';
/** Three carved windows, one per language; the chosen one opens. Nepal Bhasa stands first and largest. */
const W: { l: Lang; script: string; cls: string; note: string }[] = [
  { l: 'new', script: '\u{11423}\u{1143E}\u{11425}\u{11435}\u{1142E} \u{11428}\u{11435}\u{11432}\u{11435}', cls: 'w-new', note: 'Nepal Bhasa' }, { l: 'ne', script: 'नमस्ते', cls: '', note: 'Nepali' }, { l: 'en', script: 'Welcome', cls: '', note: 'English' }];
export function Welcome({ onDone }: { onDone: () => void }) {
  const { setLang } = useLang(); const [open, setOpen] = useState<Lang | null>(null);
  const pick = (l: Lang) => { if (open) return; setOpen(l); setLang(l); setTimeout(onDone, document.documentElement.dataset.motion === 'reduced' ? 60 : 850); };
  return <div className={`welcome ${open ? 'leaving' : ''}`}><Backdrop name="welcome" dim="dark" />
    <header><Mark animate /><Wordmark /><p>Jyapu Samaj, Lalitpur <span lang="ne">· ज्यापु समाज, ललितपुर</span></p></header>
    <div className="windows" role="group" aria-label="भाषा · Language">{W.map(w => <button key={w.l} className={`cwindow ${w.cls} ${open === w.l ? 'open' : ''} ${getConfig().defaultLang === w.l ? 'default' : ''}`} onClick={() => pick(w.l)} lang={HTML_LANG[w.l]}>
      <span className="cw-lintel" /><span className="cw-in"><i className="cw-l" /><i className="cw-r" /><span className="cw-t"><em>{w.script}</em><b>{LANG_NAME[w.l]}</b><small lang="en">{w.note}</small></span></span><span className="cw-sill" /></button>)}</div>
  </div>;
}
