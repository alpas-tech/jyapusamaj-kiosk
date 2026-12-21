import { useEffect, useState } from 'react';
import { useT, useLang } from '../data';
import { language } from '../i18n/packs';
import { cap, layout } from '../i18n/keyboards';
import { Icon } from './icons';
/** On-screen keyboard in the visitor's own script, with a Latin (or, for Latin languages, Devanagari) second layout. */
export function Keyboard({ value, onChange, latin = false }: { value: string; onChange: (v: string) => void; latin?: boolean }) {
  const t = useT(); const { lang } = useLang(); const own = language(lang).keyboard; const other = layout(own).label === 'abc' ? 'deva' : 'latn';
  const [alt, setAlt] = useState(latin && layout(own).label !== 'abc'); useEffect(() => setAlt(latin && layout(own).label !== 'abc'), [lang]);
  const k = layout(alt ? other : own); const press = (c: string) => onChange(c === 'DEL' ? [...value].slice(0, -1).join('') : k.compose ? k.compose(value, c) : value + c);
  return <div className={`kbd kbd-${alt ? other : own}`} role="group" aria-label={t('keyboard')} dir="ltr">{k.rows.map((r, i) => <div key={i}>{r.map((c, n) => c === '　' ? <i key={n} /> : <button key={c} onClick={() => press(c)}>{cap(c)}</button>)}</div>)}
    <div><button className="wide" onClick={() => setAlt(!alt)}>{layout(alt ? own : other).label}</button><button className="space" onClick={() => press(' ')} aria-label={t('space')} /><button className="wide" onClick={() => press('DEL')} aria-label={t('delete')}><Icon name="back" /></button></div></div>;
}
