#!/usr/bin/env node
// Rasterises SVG reconstructions with Chrome (the same renderer the kiosk uses, with the bundled Noto fonts) for the
// film renderer: node scripts/media/rasterize.mjs <out.png> <svg> [<out.png> <svg> ...]   (1920 px wide, cream ground)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const pairs = process.argv.slice(2); if (!pairs.length || pairs.length % 2) { console.error('usage: rasterize.mjs <out.png> <svg> ...'); process.exit(2); }
const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
const { default: puppeteer } = await import('puppeteer-core');
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' });
const page = await browser.newPage();
const font = (fam, file) => `@font-face{font-family:'${fam}';src:url('file://${path.join(ROOT, 'public/fonts', file)}')}`;
for (let i = 0; i < pairs.length; i += 2) {
  const [out, svg] = [pairs[i], path.resolve(pairs[i + 1])];
  const markup = fs.readFileSync(svg, 'utf8').replace(/<\?xml[^>]*>/, '');
  const m = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(markup); const ratio = m ? +m[2] / +m[1] : 9 / 16;
  const w = 1920, h = Math.round(w * ratio);
  await page.setViewport({ width: w, height: h });
  await page.setContent(`<html><head><style>${font('Noto Sans', 'NotoSans.ttf')}${font('Noto Sans Devanagari', 'NotoSansDevanagari.ttf')}
    html,body{margin:0;background:#e9dcc2}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${markup}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out, type: 'png' });
}
await browser.close();
