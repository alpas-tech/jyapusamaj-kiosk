#!/usr/bin/env node
// A pack language as the kiosk's starting language: a story plays in that language's own voice with its subtitles.
//   node scripts/qa/play-language.mjs es   → reports/screens/story-es-playing.jpg
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'); const L = process.argv[2] ?? 'es';
import fs from 'node:fs';
import puppeteer from 'puppeteer-core'; import { serve, chromePath } from './serve.mjs';
const srv = await serve(ROOT + '/dist'); const br = await puppeteer.launch({ executablePath: chromePath(), headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const pg = await br.newPage(); await pg.setViewport({ width: 1920, height: 1080 });
await pg.evaluateOnNewDocument(l => { window.NewaKiosk = { getConfig: () => JSON.stringify({ defaultLang: l }), setVolume() {}, heartbeat() {}, logError(j) { console.log('LOG', j); }, requestAdmin() {}, sessionReset() {} }; }, L);
const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
await pg.goto(srv.url + '?packs=all#/story/story-yomari-punhi'); await pg.waitForFunction(l => document.documentElement.lang === l, { timeout: 15000 }, L);
await new Promise(r => setTimeout(r, 1500)); await pg.evaluate(() => document.querySelector('.story-stage')?.click()); await new Promise(r => setTimeout(r, 6000));
const s = await pg.evaluate(() => { const a = document.querySelector('audio'); return { src: a?.currentSrc.split('/media/')[1], t: a?.currentTime, sub: document.querySelector('.story-sub')?.innerText, who: document.querySelector('.story-who')?.innerText, head: document.querySelector('h1,h2')?.innerText }; }, L);
console.log(JSON.stringify(s), errs.slice(0, 3)); const ok = s.src?.startsWith(`narration/${L === 'zh-Hant' ? 'zh' : L}/`) && s.t > 1 && s.sub && !errs.length; console.log(ok ? 'PASS: plays in its own voice with subtitles' : 'FAIL'); process.exitCode = ok ? 0 : 1; await pg.screenshot({ path: `${ROOT}/reports/screens/story-${L}-playing.jpg`, type: 'jpeg', quality: 80 });
await pg.goto(srv.url + '#/topic/yomari'); await new Promise(r => setTimeout(r, 2500)); console.log(await pg.evaluate(() => document.querySelector('.listen-t')?.innerText)); await br.close(); srv.close();
