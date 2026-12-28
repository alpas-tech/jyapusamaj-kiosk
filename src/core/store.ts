// Visitor settings, kiosk configuration and the native bridge. Nothing personal is ever stored.
import { useSyncExternalStore } from 'react';
import type { Lang } from '../types';

export type ThemeMode = 'day' | 'dusk' | 'auto';
export interface KioskConfig {
  appVersion?: string; contentVersion?: string; deviceName?: string; location?: string; orientation?: string;
  defaultLang: Lang; volume: number; maxVolume: number; idleSeconds: number; warnSeconds: number;
  attract: { enabled: boolean; sources: ('videos' | 'photos' | 'features')[]; secondsPerItem: number; sound: boolean; volume: number };
  accessibility: { textScale: number; highContrast: boolean; reducedMotion: boolean; captions: boolean };
  /** Generated media the visitor sees by default. Off: real photographs and recordings only, generated ambience silent and
   *  the drawn narrator figures replaced by a plain symbol. The kiosk config (staff area) can switch them on. */
  media: { ambience: boolean; characters: boolean };
  quality?: 'high' | 'balanced' | 'low'; theme?: ThemeMode; schedule?: { enabled: boolean; open: string; close: string; days: number[] };
}
interface Bridge { getConfig(): string; setVolume(v: number): void; heartbeat(j: string): void; logError(j: string): void; requestAdmin(): void; sessionReset(): void }
export const native = (): Bridge | null => (window as any).NewaKiosk ?? null;

const DEFAULTS: KioskConfig = {
  defaultLang: 'new', volume: 80, maxVolume: 100, idleSeconds: 90, warnSeconds: 20,
  attract: { enabled: true, sources: ['videos', 'photos', 'features'], secondsPerItem: 9, sound: true, volume: 40 },
  accessibility: { textScale: 1, highContrast: false, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, captions: true },
  media: { ambience: false, characters: false },
};
function readConfig(): KioskConfig {
  let c: Partial<KioskConfig> = {};
  try { const n = native(); if (n) c = JSON.parse(n.getConfig()); } catch (e) { console.warn('kiosk config unreadable, using defaults', e); }
  return { ...DEFAULTS, ...c, attract: { ...DEFAULTS.attract, ...c.attract }, accessibility: { ...DEFAULTS.accessibility, ...c.accessibility }, media: { ...DEFAULTS.media, ...c.media } };
}
export interface Settings { volume: number; muted: boolean; textScale: number; contrast: boolean; reduced: boolean; captions: boolean; theme: ThemeMode }
const initial = (c: KioskConfig): Settings => ({ volume: c.volume, muted: false, textScale: c.accessibility.textScale, contrast: c.accessibility.highContrast, reduced: c.accessibility.reducedMotion, captions: c.accessibility.captions, theme: c.theme ?? 'day' });

let config = readConfig(); let settings = initial(config);
const subs = new Set<() => void>(); const emit = () => subs.forEach(f => f());
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** The theme on screen: 'auto' follows the kiosk's own clock (day 06:00–18:00), nothing is fetched. */
export const shownTheme = (m: ThemeMode, d = new Date()): 'day' | 'dusk' => m === 'auto' ? (d.getHours() >= 6 && d.getHours() < 18 ? 'day' : 'dusk') : m;
setInterval(() => { if (settings.theme === 'auto' && document.documentElement.dataset.theme !== shownTheme('auto')) { apply(); emit(); } }, 60_000);
function apply() {
  const r = document.documentElement;
  r.dataset.scale = String(settings.textScale); r.dataset.contrast = settings.contrast ? 'high' : 'normal'; r.dataset.motion = settings.reduced ? 'reduced' : 'full'; r.dataset.theme = shownTheme(settings.theme); r.dataset.themeMode = settings.theme;
}
export function set(p: Partial<Settings>) {
  settings = { ...settings, ...p }; apply();
  if ('volume' in p || 'muted' in p) native()?.setVolume(settings.muted ? 0 : settings.volume);
  emit();
}
export const resetSettings = () => { settings = initial(config); apply(); native()?.setVolume(settings.volume); emit(); };
export const getConfig = () => config; export const getSettings = () => settings;
export const useSettings = () => useSyncExternalStore(sub, getSettings);
export const useConfig = () => useSyncExternalStore(sub, getConfig);
/** Element gain. On the kiosk the device volume carries the level, so elements play at full gain. */
export const gain = () => settings.muted ? 0 : native() ? 1 : settings.volume / 100;
apply();
addEventListener('newa:config', () => { config = readConfig(); resetSettings(); });
export const logError = (where: string, e: unknown) => { const m = { where, message: String((e as any)?.message ?? e).slice(0, 400), route: location.hash }; console.error(where, e); try { native()?.logError(JSON.stringify(m)); } catch { /* bridge gone */ } };
