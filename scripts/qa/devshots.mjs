#!/usr/bin/env node
// Quick screenshots from the running dev server (npx vite --port 5182), one page at a time, for design work.
//   node scripts/qa/devshots.mjs <tag> <route>[@en|@ne|@day|@hc|@rtl] ...
// Writes reports/screens-dev/<tag>-<route>.jpg and prints page errors. A lock (build/devshots.lock) lets only one
// browser run at a time, so several people or agents can use it without overloading the machine.
import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core'; import { chromePath } from './serve.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const [tag, ...routes] = process.argv.slice(2); if (!tag || !routes.length) { console.log('usage: devshots.mjs <tag> <route>[@en|@ne|@day|@hc|@rtl] ...'); process.exit(1); }
const out = path.join(ROOT, 'reports/screens-dev'); fs.mkdirSync(out, { recursive: true });
const lock = path.join(ROOT, 'build/devshots.lock'); fs.mkdirSync(path.dirname(lock), { recursive: true });
for (let t = 0; ; t++) { try { fs.mkdirSync(lock); break; } catch { if (t > 240) { console.log('lock busy for 4 minutes; remove build/devshots.lock if no screenshot run is active'); process.exit(2); } await new Promise(z => setTimeout(z, 1000)); } }
const release = () => { try { fs.rmdirSync(lock); } catch {} }; process.on('exit', release); process.on('SIGINT', () => process.exit(130));
const base = process.env.DEV_URL ?? 'http://localhost:5182';
const br = await puppeteer.launch({ executablePath: chromePath(), headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await br.newPage(); await pg.setViewport({ width: 1920, height: 1080 }); const errs = []; pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
for (const spec of routes) {
  const [r, ...opt] = spec.split('@'); const pack = opt.find(o => !['en', 'ne', 'new', 'day', 'hc'].includes(o) && o !== 'rtl');
  try {
    await pg.evaluateOnNewDocument(o => { if (o.includes('rtl')) localStorage.setItem('kiosk.mode', '1'); }, opt);
    await pg.goto(`${base}/${pack || opt.includes('rtl') ? '?packs=all' : ''}#/${r === '-' ? 'home' : r}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await pg.waitForSelector('.shell, .attract', { timeout: 20000 });
    for (const l of ['en', 'ne']) if (opt.includes(l)) await pg.click(`.lang-switch [lang="${l}"]`).catch(() => {});
    if (opt.includes('day')) await pg.evaluate(() => { document.documentElement.dataset.theme = 'day'; });
    if (opt.includes('hc')) await pg.evaluate(() => { document.documentElement.dataset.contrast = 'high'; });
    await new Promise(z => setTimeout(z, 3500));
    const f = path.join(out, `${tag}-${spec.replace(/[\/@]/g, '_')}.jpg`); await pg.screenshot({ path: f, quality: 72, type: 'jpeg' }); console.log(f);
  } catch (e) { console.log('failed', spec, e.message.slice(0, 100)); }
}
await br.close(); if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 6));
