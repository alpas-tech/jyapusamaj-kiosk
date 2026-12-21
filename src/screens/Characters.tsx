import { useEffect, useRef, useState } from 'react';
import { Narrator, LOOKS } from '../components/Narrator';
import { useT } from '../data';

/** QA gallery of the narrator family; also demonstrates lip sync on a synthetic viseme loop. */
export function CharactersScreen() {
  const t = useT(); const t0 = useRef(performance.now()); const [speak, setSpeak] = useState(true);
  const demo: [number, string][] = []; const seq = 'XAMEOLASFAEXOMAELSX';
  for (let i = 0; i < 400; i++) demo.push([i * 0.11, seq[i % seq.length]]);
  useEffect(() => { const id = setInterval(() => setSpeak(s => !s), 4000); return () => clearInterval(id); }, []);
  return (
    <div className="characters">
      <h1>{t('narratedBy')}</h1>
      <div className="char-grid">{Object.keys(LOOKS).map(k => (
        <figure key={k}><div className="char-medal"><Narrator who={k} getTime={() => ((performance.now() - t0.current) / 1000) % 44} visemes={demo} speaking={speak} /></div>
          <figcaption>{t('char_' + k) !== 'char_' + k ? t('char_' + k) : k}</figcaption></figure>))}</div>
    </div>
  );
}
