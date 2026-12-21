#!/usr/bin/env node
// QA screenshots of the built kiosk (dist/) at the kiosk's native 1920×1080.
//   node scripts/qa/screens.mjs [route ...] [--lang new|ne|en] [--quality high|balanced|low] [--cpu 4] [--wait 2500]
// Writes reports/screens/<name>.png. With --cpu N, Chrome's CPU is throttled N× (approximates the Rockchip SoC).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const args = process.argv.slice(2); const flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const lang = flag('--lang', 'new'), quality = flag('--quality', 'high'), cpu = +flag('--cpu', 1), wait = +flag('--wait', 2500);
const routes = args.length ? args : ['attract', '', 'topic/krishna-mandir', 'category/architecture', 'quiz', 'characters'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
const dist = path.join(ROOT, 'dist'); const out = path.join(ROOT, 'reports/screens'); fs.mkdirSync(out, { recursive: true });
const srv = await new Promise(res => { const s = http.createServer((req, rsp) => {
  let f = path.join(dist, decodeURIComponent(req.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(rsp);
}).listen(0, () => res(s)); });
const base = `http://127.0.0.1:${srv.address().port}/`;
const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
const { default: puppeteer } = await import('puppeteer-core');
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'] });
const report = [];
for (const r of routes) {
  const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
  const errors = []; page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(String(e)));
  if (cpu > 1) { const c = await page.createCDPSession(); await c.send('Emulation.setCPUThrottlingRate', { rate: cpu }); }
  const t0 = Date.now();
  await page.goto(`${base}?quality=${quality}#/`, { waitUntil: 'networkidle0' });
  if (r !== 'attract') {
    await page.click(`.begin-${lang}`).catch(() => {});
    if (r) await page.evaluate(h => { location.hash = '#/' + h; }, r);
  }
  await new Promise(z => setTimeout(z, wait));
  const name = `${(r || 'home').replace(/\//g, '_')}-${lang}-${quality}${cpu > 1 ? `-cpu${cpu}` : ''}`;
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  const fps = await page.evaluate(() => new Promise(res => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 1000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
  report.push({ route: r, name, ms: Date.now() - t0, fps, errors });
  console.log(`${name}: ${fps} fps${errors.length ? `, ${errors.length} console errors: ${errors[0].slice(0, 160)}` : ''}`);
  await page.close();
}
await browser.close(); srv.close();
fs.writeFileSync(path.join(out, `report-${lang}-${quality}${cpu > 1 ? `-cpu${cpu}` : ''}.json`), JSON.stringify(report, null, 2));
