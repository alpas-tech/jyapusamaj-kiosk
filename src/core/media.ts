// One place that knows what is sounding: applies volume, keeps a single foreground sound, reports real playback.
import { gain, useSettings } from './store';
import { useEffect } from 'react';
const active = new Map<HTMLMediaElement, number>(); // element -> currentTime at the last check
const isAmbient = (m: HTMLMediaElement) => m.muted || m.dataset.ambient !== undefined;
function onPlay(m: HTMLMediaElement) {
  if (isAmbient(m)) return;
  active.forEach((_, o) => { if (o !== m) o.pause(); });
  active.set(m, -1); m.volume = gain();
}
document.addEventListener('play', e => onPlay(e.target as HTMLMediaElement), true);
/** True only while something is really advancing: a stalled or broken file must not keep a session open. */
export function mediaAdvancing(): boolean {
  let on = false;
  active.forEach((t, m) => { if (m.paused || m.ended || (!m.isConnected && !m.dataset.free)) { active.delete(m); return; } if (m.currentTime !== t) on = true; active.set(m, m.currentTime); });
  return on;
}
export const anyPlaying = () => [...active.keys()].some(m => !m.paused && !m.ended);
export function stopAll() { active.forEach((_, m) => m.pause()); active.clear(); document.querySelectorAll('audio,video').forEach(m => { if (!isAmbient(m as HTMLMediaElement)) (m as HTMLMediaElement).pause(); }); }
/** Short sounds that have no element in the page (a pronounced word). */
export function say(src: string) { const a = new Audio(src); a.dataset.free = '1'; a.addEventListener('play', () => onPlay(a)); a.play().catch(() => {}); return a; }
export function useVolumeSync() { const s = useSettings(); useEffect(() => { active.forEach((_, m) => { m.volume = gain(); }); }, [s.volume, s.muted]); }
let paused: HTMLMediaElement[] = [];
addEventListener('newa:pause', () => { paused = [...active.keys()].filter(m => !m.paused); paused.forEach(m => m.pause()); });
addEventListener('newa:resume', () => { paused.forEach(m => m.isConnected && m.play().catch(() => {})); paused = []; });
