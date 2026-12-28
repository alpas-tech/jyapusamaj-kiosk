/** Language code from content/i18n/languages.json. 'new', 'ne' and 'en' are core; the others are packs. */
export type Lang = string;
export type L10n = { en: string; ne: string | null; new: string | null };
/** label: 'recorded-voice' (a consenting person, credited as speaker) or 'synthetic-voice…' */
export interface Voice { audio: string; subtitles: string | null; timing: string | null; duration: number; label: string; voice: string | null; speaker?: string | null }
export type Voices = Partial<Record<Lang, Voice>>;
export interface Photo {
  id: string; small: string; large: string; master: string; webp: { master: string; large: string; small: string } | null; depth: string | null; w: number; h: number;
  caption: string; captionNe?: string | null; location: string | null; creator: string | null; licence: string; licenceUrl: string | null; sourceUrl: string; qr?: string | null;
  credit: string; source: string; kind: 'photograph' | 'artwork' | 'object';
}
export interface Recording { id: string; title: string; description: string; file: string; duration: number; place: string; recorded: string | null;
  recordist: string; source: string; sourceUrl: string; qr?: string | null; licence: string; kind: 'field-recording' | 'music' }
export interface VideoClip { id: string; title: string; description: string; file: string; poster: string; duration: number; width: number; height: number;
  place: string; recorded: string | null; creator: string; licence: string; source: string; sourceUrl: string ; qr?: string | null }
export interface Category { id: string; order: number; title: L10n; blurb: string; icon: string; count: number; subcategories: string[];
  i18n?: { ne: { title: string; blurb: string } | null; neSubcategories?: Record<string, string> } }
/** Draft Nepali versions of the longer topic texts (content/translations/ne/long.json). */
export interface LongText { description: string; fact: string | null; child: string | null; culturalSignificance: string | null; steps: [string, string][]; features: string[] }
export interface Entity {
  id: string; category: string; subcategory: string; title: L10n; altNames: string[];
  nepalBhasa: { term: string | null; romanized: string; meaning: string }[];
  summary: string; description: string; history: string | null; culturalSignificance: string | null;
  religiousSignificance: string | null; socialSignificance: string | null; traditions: string[]; geography: string[];
  period: string | null; communities: string[]; regionalVariations: { place: string; note: string }[]; practices: string[];
  process: { step: string; detail: string }[] | null; symbolism: string[]; events: string[]; facts: string[];
  audiences: { child: string; tourist: string; advanced: string | null };
  timeline: { date: string; sortYear: number; label: string; sources: string[] }[];
  related: { id: string; relation: string }[]; connections: { id: string; relation: string }[];
  recommendations: { id: string; score: number; why: string }[];
  sources: string[]; confidence: 'high' | 'medium' | 'low'; verification: string;
  translationStatus: { ne: string; new: string };
  visual: { template: string; palette: string[]; features: string[]; caption: string };
  illustration: string; hotspots: { x: number | null; y: number | null; label: string }[]; storyId: string | null;
  voice: Voices;
  photos: { hero: Photo | null; gallery: Photo[]; scenes: Photo[] };
  recordings: Recording[];
  videos: VideoClip[];
  i18n: { ne: { title: string; summary: string; status: string; long?: LongText | null } | null; new: { title: string; lead: string | null; article: string; status: string } | null };
  quiz: { q: string; options: string[]; answer: number; explain: string }[]; formats: string[]; version: number;
}
export interface Scene {
  n: number; heading: string; narration: string; image: string; photo: Photo | null; voice: Voices;
  i18n: { ne: { heading: string; narration: string } | null };
}
export interface Story {
  id: string; entityId: string; title: string; category: string; palette: string[];
  bed: { file: string; mood: string; kind: string } | null;
  films: Partial<Record<Lang, { file: string; duration: number; width: number; subtitles: string | null }>>;
  i18n: { ne: { title: string; status: string } | null };
  scenes: Scene[];
}
export interface Source { id: string; title: string; publisher: string | null; url: string | null; qr?: string | null; alt?: Record<string, { title: string; url: string; qr: string | null }> | null; accessed: string | null; type: string; reliability: string; notes: string | null }
export interface QuizQ { id: string; entityId: string; category: string; q: string; options: string[]; answer: number; explain: string;
  i18n: { ne: { q: string; options: string[]; explain: string } | null } }
export interface Knowledge {
  generated: string; contentVersion: number; notice: string; texts?: Record<string, string>;
  categories: Category[]; entities: Entity[]; stories: Story[];
  timeline: { date: string; sortYear: number; label: string; ne?: { label: string; date: string } | null; sources: string[]; entityId: string; entityTitle: string; category: string }[];
  quiz: QuizQ[];
  vocab: { term: string | null; romanized: string; meaning: string; meaningNe?: string | null; entityId: string; entityTitle: string; category: string; voice: { audio: string; duration: number; label: string } | null }[];
  sources: Source[];
}
export interface SearchDoc { id: string; type: 'topic' | 'story'; category: string; title: string; ne: string | null; new: string | null; alt: string[]; terms: string[]; text: string }
