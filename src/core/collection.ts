import { useEffect, useState } from 'react';
import { useLang, type Txt } from '../data';
import { key } from '../i18n/packs';
import { logError } from './store';

/** One field of the Jyapu Samaj Museum catalogue: its Nepali text and the English gloss it gives in brackets. */
export type Two = { ne: string | null; en: string | null } | null;
export interface CollectionPhoto { small: string; large: string; w: number; h: number }
export interface CollectionObject {
  id: string; n: number; name: { raw: string | null; native: string | null; latin: string | null };
  description: Two; accession: Two; material: Two; measurement: Two; weight: Two; condition: Two;
  groups: string[]; photos: CollectionPhoto[]; related: string[]; sourceUrl: string; qr: string | null;
  /** a synthetic voice reading the catalogue's own Nepali or English text */
  voice?: Partial<Record<'ne' | 'en', { audio: string; subtitles: null; timing: null; duration: number; label: string; voice: string | null }>>;
}
export interface Collection {
  source: { title: string; publisher: string; url: string; accessed: string; objectsStated: number; qr: string | null };
  language: string; rights: { holder: string; basis: string; status: string }; groups: Record<string, number>; objects: CollectionObject[];
}

// Loaded once, on the first collection screen, and kept: about 0.5 MB of text.
let cache: Promise<Collection> | null = null;
export function useCollection(): Collection | null {
  const [c, setC] = useState<Collection | null>(null);
  useEffect(() => {
    cache ??= fetch('data/collection.json').then(r => { if (!r.ok) throw new Error(`collection: ${r.status}`); return r.json(); });
    let live = true; cache.then(x => live && setC(x)).catch(e => { cache = null; logError('collection', e); });
    return () => { live = false; };
  }, []);
  return c;
}

/** The reading in the visitor's language, or the nearest one; Listen names the language when it differs. */
export function useObjVoice() {
  const { lang } = useLang();
  return (o: CollectionObject) => { const order: ('ne' | 'en')[] = lang === 'new' || lang === 'ne' ? ['ne', 'en'] : ['en', 'ne']; for (const l of order) { const v = o.voice?.[l]; if (v) return { ...v, lang: l }; } return null; };
}
/** A catalogue field in the visitor's language. The Nepali and English are the museum's own (status 'source');
 *  a pack shows its draft translation of the English gloss when it has one; anything else is a labelled fallback. */
export function useTwo() {
  const { lang, pack } = useLang();
  return (x: Two): Txt | null => {
    if (!x || !(x.ne || x.en)) return null;
    if (pack && x.en) { const s = pack.t[key(x.en)]; if (s) return { text: s, lang: pack.lang, status: pack.review === 'reviewed' ? 'reviewed' : 'draft' }; }
    const order: ('ne' | 'en')[] = lang === 'new' || lang === 'ne' ? ['ne', 'en'] : ['en', 'ne'];
    for (const l of order) if (x[l]) return { text: x[l]!, lang: l, status: 'source' };
    return null;
  };
}
