#!/usr/bin/env node
// Rasterise SVGs from public/brand with Chrome.  node scripts/brand-raster.mjs [previewDir]
import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); const B = path.join(ROOT, 'public/brand');
const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
const br = await puppeteer.launch({ executablePath: chrome, headless: 'new' }); const pg = await br.newPage();
const shot = async (svgs, w, h, out, bg = 'transparent') => {
  await pg.setViewport({ width: w, height: h });
  await pg.setContent(`<body style="margin:0;background:${bg};display:flex;flex-wrap:wrap;gap:0;align-content:flex-start">${svgs}</body>`);
  await pg.screenshot({ path: out, omitBackground: bg === 'transparent' });
};
const read = f => fs.readFileSync(path.join(B, f), 'utf8');
for (const [s, src, dst] of [[512, 'icon.svg', 'icon-512.png'], [192, 'icon.svg', 'icon-192.png'], [180, 'icon-square.svg', 'apple-touch-icon.png'], [48, 'icon.svg', 'favicon-48.png']])
  await shot(read(src).replace('<svg ', `<svg width="${s}" height="${s}" `), s, s, path.join(B, dst));
if (process.argv[2]) await shot(fs.readdirSync(B).filter(f => /^(logo|mark|icon|pattern|frieze).*svg$/.test(f)).map(f =>
  `<div style="width:380px;height:230px;background:${/light|white|pattern|frieze/.test(f) ? '#171513' : '#F6EFE3'};display:grid;place-items:center">${read(f).replace('<svg ', '<svg style="max-width:340px;max-height:200px;height:190px" ')}</div>`).join(''), 1900, 1160, path.join(process.argv[2], 'brand.png'), '#777');
await br.close();
