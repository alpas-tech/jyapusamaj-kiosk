#!/usr/bin/env node
// Stability: walks through many screens again and again in one page and measures memory after garbage collection.
//   node scripts/qa/soak.mjs [cycles=5]     Writes reports/qa/soak.json. Growth that continues from cycle to cycle is a leak.
import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core'; import { serve, chromePath } from './serve.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'); const cycles = +(process.argv[2] ?? 5);
const srv = await serve(path.join(ROOT, 'dist')); const br = await puppeteer.launch({ executablePath: chromePath(), headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--js-flags=--expose-gc'] });
const pg = await br.newPage(); await pg.setViewport({ width: 1920, height: 1080 }); const errors = []; pg.on('pageerror', e => errors.push(e.message)); pg.on('console', m => m.type() === 'error' && errors.push(m.text()));
const R = ['', 'explore', 'category/food', 'topic/yomari', 'story/story-rice-cultivation', 'topic/dhime', 'music', 'food/yomari', 'clothing', 'architecture', 'map', 'calendar/3', 'timeline', 'play/memory', 'play/puzzle', 'quiz', 'script', 'language', 'guides/farmer', 'connections/dhime', 'search', 'photos', 'watch/story-rice-cultivation', 'listen', 'credits', 'story/story-araniko'];
await pg.goto(`${srv.url}?quality=balanced#/explore`); await pg.waitForSelector('.sill'); const out = [];
for (let c = 0; c < cycles; c++) {
  for (const r of R) { await pg.evaluate(r => { location.hash = '#/' + r; }, r); await new Promise(z => setTimeout(z, 420)); }
  await pg.evaluate(() => { location.hash = '#/about'; }); await new Promise(z => setTimeout(z, 700)); await pg.evaluate(() => { gc(); gc(); });
  const m = await pg.metrics(); out.push({ cycle: c + 1, heapMB: +(m.JSHeapUsedSize / 1e6).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, media: await pg.evaluate(() => document.querySelectorAll('audio,video,canvas').length) }); console.log(JSON.stringify(out.at(-1)));
}
await br.close(); srv.close(); const a = out[1] ?? out[0], b = out.at(-1); const perCycle = (b.heapMB - a.heapMB) / Math.max(1, out.length - 2);
const ok = !errors.length && perCycle < 1.5 && b.listeners < a.listeners * 1.2; fs.writeFileSync(path.join(ROOT, 'reports/qa/soak.json'), JSON.stringify({ ran: new Date().toISOString(), screens: R.length * cycles, ok, heapGrowthPerCycleMB: +perCycle.toFixed(2), errors: errors.slice(0, 10), out }, null, 1));
console.log(ok ? 'stable' : 'NOT stable', `${perCycle.toFixed(2)} MB per cycle`, errors.slice(0, 3)); process.exit(ok ? 0 : 1);
