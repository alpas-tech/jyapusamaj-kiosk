// Language registry and offline language packs (docs/LOCALIZATION_ARCHITECTURE.md).
// Core languages live in the knowledge bundle. Every other language is one file, loaded only when a visitor
// chooses it, plus its fonts and narration. No translation ever happens on the device.
import registry from '../../content/i18n/languages.json';
import type { Lang, Voice } from '../types';

export interface Language { code: Lang; name: string; en: string; html: string; script: string; dir: string; group: string; hello: string; core?: boolean; fallback: Lang[]; keyboard: string }
export interface PackInfo { code: Lang; file: string; format: number; version: string; bytes: number; sha256: string; offered: boolean; review: string; fonts: { family: string; file: string; role: 'text' }[]; coverage: { strings: number; narration: number } }
export interface Pack { format: number; lang: Lang; version: string; review: string; ui: Record<string, string>; t: Record<string, string>; voice: Record<string, Omit<Voice, 'label'>>; find?: Record<string, string> }
export const PACK_FORMAT = 1;
export const LANGUAGES = registry.languages as Language[];
export const language = (l: Lang): Language => LANGUAGES.find(x => x.code === l) ?? { code: l, name: l, en: l, html: l, script: 'latn', dir: 'ltr', group: 'asia', hello: '', fallback: ['en'], keyboard: 'latn' };

/** 53-bit string hash (cyrb53), base 36. The pack builder uses the same function: scripts/pipeline/i18n.mjs. */
export function key(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const loadedFonts = new Set<string>();
async function loadFonts(info: PackInfo) {
  await Promise.all(info.fonts.map(async f => {
    if (loadedFonts.has(f.file)) return;
    const face = new FontFace(f.family, `url("${f.file}")`, { weight: '100 900', display: 'block' }); await face.load(); document.fonts.add(face); loadedFonts.add(f.file);
  }));
}
/** Loads one pack completely (text and fonts) or throws; a half-loaded language is never shown. */
export async function loadPack(info: PackInfo): Promise<Pack> {
  if (info.format !== PACK_FORMAT) throw new Error(`language pack ${info.code}: format ${info.format}, this application reads ${PACK_FORMAT}`);
  const [p] = await Promise.all([fetch(info.file).then(r => { if (!r.ok) throw new Error(`${info.file}: ${r.status}`); return r.json() as Promise<Pack>; }), loadFonts(info)]);
  if (p.format !== PACK_FORMAT || p.lang !== info.code) throw new Error(`language pack ${info.code}: wrong contents`);
  return p;
}
