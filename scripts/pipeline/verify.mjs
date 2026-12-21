// production:verify — build the kiosk, generate the offline service worker, then drive every
// published route in headless Chrome and check that content renders without errors.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execSync } from 'node:child_process';
import { ROOT, P, readJSON, writeJSON, stage } from '../lib/common.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.ttf': 'font/ttf', '.txt': 'text/plain' };
function serve(dir) {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let f = path.join(dir, decodeURIComponent(req.url.split('?')[0]));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { rsp.writeHead(404); return rsp.end('not found'); }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, () => res(srv));
  });
}

export function verify() {
  return stage('production:verify', async () => {
    const result = { ok: false, tested: [], routesVisited: 0, storiesPlayed: 0, consoleErrors: [], failures: [], missingFiles: [] };
    try {
      execSync('npx tsc -p tsconfig.json', { cwd: ROOT, stdio: 'pipe' });
      execSync('npx vite build --logLevel error', { cwd: ROOT, stdio: 'pipe' });
      execSync('node scripts/pipeline/sw.mjs', { cwd: ROOT, stdio: 'inherit' });
    } catch (e) {
      result.error = `build failed: ${(e.stdout || e.stderr || e.message).toString().slice(0, 1500)}`;
      writeJSON(path.join(P.build, 'verify.json'), result); console.log('  ✗ ' + result.error); return result;
    }
    const dist = path.join(ROOT, 'dist');
    const k = readJSON(path.join(dist, 'data/knowledge.json'));
    // every asset referenced by the bundle must ship in dist
    const voiceRefs = v => Object.values(v ?? {}).flatMap(x => [x.audio, x.subtitles, x.timing]);
    const photoRefs = p => p ? [p.small, p.large, p.master, p.depth, ...Object.values(p.webp ?? {})] : [];
    const refs = [
      ...k.entities.flatMap(e => [e.illustration, ...voiceRefs(e.voice), ...(e.recordings ?? []).map(r => r.file), ...(e.videos ?? []).flatMap(v => [v.file, v.poster]), ...[e.photos.hero, ...e.photos.gallery, ...e.photos.scenes].flatMap(photoRefs)]),
      ...k.stories.flatMap(s => [s.bed?.file, ...Object.values(s.films ?? {}).flatMap(f => [f.file, f.subtitles]), ...s.scenes.flatMap(sc => [sc.image, ...voiceRefs(sc.voice), ...photoRefs(sc.photo)])]),
      ...k.vocab.map(v => v.voice?.audio),
    ].filter(Boolean).map(r => r.replace(/^\//, ''));
    // every photograph must carry provenance; no clip may be labelled with the wrong language
    for (const e of k.entities) for (const p of [e.photos.hero, ...e.photos.gallery]) if (p && (!p.licence || !p.sourceUrl || !p.credit)) result.failures.push(`photo without provenance: ${p.id}`);
    for (const e of k.entities) for (const [l, v] of Object.entries(e.voice ?? {})) if (!v.audio.includes(`/narration/${l}/`)) result.failures.push(`voice language mismatch: ${e.id} ${l}`);
    result.missingFiles = refs.filter(r => !fs.existsSync(path.join(dist, r)));
    // A git-based host (Netlify) builds from the repository, so a referenced asset that is not tracked would 404 there
    // even though it exists on this machine. Reported separately: it does not affect the offline kiosk package.
    try { const tracked = new Set(execSync('git ls-files -z public', { cwd: ROOT, maxBuffer: 1 << 28 }).toString().split('\0'));
      result.untrackedAssets = [...new Set(refs)].filter(r => !tracked.has(`public/${r}`)); if (result.untrackedAssets.length) console.log(`  ! ${result.untrackedAssets.length} referenced assets are not in git (web deployments would miss them), e.g. ${result.untrackedAssets.slice(0, 3).join(', ')}`);
    } catch { /* not a git checkout */ }
    if (!fs.existsSync(path.join(dist, 'sw.js'))) result.failures.push('service worker missing');

    const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
    if (!chrome) { result.error = 'Chrome not found: browser smoke test skipped'; writeJSON(path.join(P.build, 'verify.json'), result); return result; }
    const srv = await serve(dist); const base = `http://127.0.0.1:${srv.address().port}/`;
    const { default: puppeteer } = await import('puppeteer-core');
    const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
    try {
      const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
      page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) result.consoleErrors.push(`${page.url()}: ${m.text()}`.slice(0, 300)); });
      page.on('pageerror', e => result.consoleErrors.push(`${page.url()}: ${e.message}`.slice(0, 300)));
      await page.goto(base, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.attract', { timeout: 15000 });
      await page.click('.begin-en'); await page.waitForSelector('.cat-grid');
      const check = async (route, selector, extra) => {
        await page.evaluate(r => { location.hash = r; }, route);
        try { await page.waitForSelector(selector, { timeout: 8000 }); if (extra) await extra(); result.routesVisited++; return true; }
        catch (e) { result.failures.push(`${route}: ${e.message.slice(0, 160)}`); return false; }
      };
      for (const r of [['#/timeline', '.tl-card'], ['#/quiz', '.quiz'], ['#/language', '.vocab-grid'], ['#/connections', '.node-center'], ['#/about', '.notice'], ['#/stories', '.story-tile']]) await check(...r);
      await check('#/search', '.search-input', async () => {
        const first = k.entities[0]?.title.en.split(/\s+/)[0] ?? 'a';
        await page.type('.search-input', first); await page.waitForSelector('.card', { timeout: 5000 });
      });
      for (const c of k.categories) await check(`#/category/${c.id}`, '.card');
      for (const e of k.entities) {
        const ok = await check(`#/topic/${e.id}`, '.topic-hero h1', async () => {
          const h = await page.$eval('.topic-hero h1', n => n.textContent);
          if (!h) throw new Error('empty title');
          const imgOk = await page.$eval(e.photos.hero ? '.topic-hero img, .topic-hero canvas' : '.illus img', i => i.tagName === 'CANVAS' ? true : new Promise(r => i.complete ? r(i.naturalWidth > 0) : (i.onload = () => r(true), i.onerror = () => r(false))));
          if (!imgOk) throw new Error('illustration failed to load');
          for (const tab of await page.$$('.tabs button')) await tab.click();
          if (e.hotspots.length) await page.click('.hotspot');
        });
        if (ok) result.tested.push(e.id);
      }
      for (const s of k.stories) {
        const ok = await check(`#/story/${s.id}`, '.story .scene.on', async () => {
          const ready = await page.$eval('.story audio', a => new Promise(r => {
            if (a.readyState >= 1) return r(a.duration > 0);
            a.onloadedmetadata = () => r(a.duration > 0); a.onerror = () => r(false); setTimeout(() => r(false), 6000);
          }));
          if (!ready) throw new Error('scene audio did not load');
        });
        if (ok) result.storiesPlayed++;
      }
      await check('#/', '.cat-grid');
    } finally { await browser.close(); srv.close(); }
    result.ok = !result.failures.length && !result.missingFiles.length && !result.consoleErrors.length;
    writeJSON(path.join(P.build, 'verify.json'), result);
    console.log(`  ${result.routesVisited} routes ok, ${result.tested.length}/${k.entities.length} topics, ${result.storiesPlayed}/${k.stories.length} stories, ${result.failures.length} failures, ${result.missingFiles.length} missing files, ${result.consoleErrors.length} console errors`);
    [...result.failures, ...result.missingFiles, ...result.consoleErrors].slice(0, 20).forEach(x => console.log('   ✗ ' + x));
    return result;
  });
}
