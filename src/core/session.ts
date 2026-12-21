// Session lifecycle: idle detection, a warning with a real chance to continue, then a full reset.
// Watching or listening counts as presence, so nothing is ever cut off mid-story.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfig, native, resetSettings } from './store';
import { mediaAdvancing, anyPlaying, stopAll } from './media';

export function useSession(running: boolean, onReset: () => void) {
  const cfg = useConfig(); const last = useRef(performance.now()); const [left, setLeft] = useState<number | null>(null);
  const reset = useRef(onReset); reset.current = onReset;
  const stay = useCallback(() => { last.current = performance.now(); setLeft(null); }, []);
  const end = useCallback(() => { stopAll(); resetSettings(); setLeft(null); native()?.sessionReset(); reset.current(); }, []);
  useEffect(() => {
    if (!running) { setLeft(null); return; }
    last.current = performance.now();
    let warning = false;
    // While the warning shows, only its own button (or any deliberate touch) continues the session.
    const touch = () => { last.current = performance.now(); if (warning) { warning = false; setLeft(null); } };
    const evs = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const; evs.forEach(e => addEventListener(e, touch, { passive: true }));
    const id = setInterval(() => {
      if (mediaAdvancing()) { last.current = performance.now(); if (warning) { warning = false; setLeft(null); } return; }
      const idle = (performance.now() - last.current) / 1000; const over = idle - cfg.idleSeconds;
      if (over >= cfg.warnSeconds) { warning = false; end(); }
      else if (over >= 0) { warning = true; setLeft(Math.ceil(cfg.warnSeconds - over)); }
    }, 500);
    return () => { clearInterval(id); evs.forEach(e => removeEventListener(e, touch)); };
  }, [running, cfg.idleSeconds, cfg.warnSeconds, end]);
  return { left, total: cfg.warnSeconds, stay, end };
}
/** Tells the native watchdog that the page is alive. */
export function useHeartbeat() {
  useEffect(() => { const beat = () => { try { native()?.heartbeat(JSON.stringify({ route: location.hash, playing: anyPlaying(), heapMB: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1e6) })); } catch { /* bridge gone */ } };
    beat(); const id = setInterval(beat, 5000); return () => clearInterval(id); }, []);
}
