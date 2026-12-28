// Ambient bed engine: gapless Web Audio loops with crossfades and ducking under narration.
import { url } from '../data';
import { getConfig } from '../core/store';
/** The bed to play, or null. Generated ambience plays only when the kiosk config switches it on (off by default);
 *  a real field recording always may. */
export const allowedBed = (b: { file: string; kind: string } | null | undefined): string | null =>
  b && (getConfig().media.ambience || !/synthetic|generated/i.test(b.kind)) ? b.file : null;
let ctx: AudioContext | null = null; let master: GainNode | null = null;
let current: { file: string; src: AudioBufferSourceNode; g: GainNode } | null = null;
const buffers = new Map<string, Promise<AudioBuffer>>();
const BED_LEVEL = 0.8, DUCKED = 0.28; // relative to the −26 LUFS master; ducked ≈ −9 dB
let ducked = false;
const ac = () => { if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.connect(ctx.destination); } return ctx; };
const load = (f: string) => { if (!buffers.has(f)) buffers.set(f, fetch(url(f)).then(r => r.arrayBuffer()).then(b => ac().decodeAudioData(b))); return buffers.get(f)!; };

export async function playBed(file: string | null) {
  if (current?.file === file) return;
  const c = ac(); if (c.state === 'suspended') c.resume().catch(() => {});
  if (current) { const old = current; old.g.gain.setTargetAtTime(0, c.currentTime, 0.6); setTimeout(() => { try { old.src.stop(); } catch {} }, 3000); current = null; }
  if (!file) return;
  try {
    const buf = await load(file);
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = c.createGain(); g.gain.value = 0; src.connect(g).connect(master!); src.start();
    g.gain.setTargetAtTime(ducked ? DUCKED : BED_LEVEL, c.currentTime, 0.8);
    current = { file, src, g };
  } catch { /* bed is optional; narration never depends on it */ }
}
export function duck(on: boolean) {
  ducked = on; if (!ctx || !current) return;
  current.g.gain.setTargetAtTime(on ? DUCKED : BED_LEVEL, ctx.currentTime, on ? 0.12 : 0.5);
}
export const stopBed = () => playBed(null);
