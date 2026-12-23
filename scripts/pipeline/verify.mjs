// production:verify — build the kiosk, generate the offline service worker, then drive every
// published route in headless Chrome and check that content renders without errors.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { serve } from '../qa/serve.mjs';
import { ROOT, P, readJSON, writeJSON, stage } from '../lib/common.mjs';

export function verify() {
  return stage('production:verify', async () => {
    const result = { ok: false, tested: [], routesVisited: 0, storiesPlayed: 0, consoleErrors: [], failures: [], missingFiles: [] };
    if (!process.env.VERIFY_ONLY) try {
      execSync('npx tsc -p tsconfig.json', { cwd: ROOT, stdio: 'pipe' });
      execSync('npx vite build --logLevel error', { cwd: ROOT, stdio: 'pipe', env: { ...process.env, LINK_MEDIA: '1' } }); // links media instead of copying 5+ GB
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
    const srv = await serve(dist); const base = srv.url;
    const { default: puppeteer } = await import('puppeteer-core');
    const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
    // Every route is opened by a few pages working through one shared list.
    const loaded = sel => async page => { const ok = await page.$eval(sel, n => n.tagName === 'CANVAS' ? true : new Promise(r => n.complete ? r(n.naturalWidth > 0) : (n.onload = () => r(true), n.onerror = () => r(false), setTimeout(() => r(false), 8000)))); if (!ok) throw new Error('image failed to load'); };
    const jobs = [
      ...[['', '.home-feature h1'], ['explore', '.s-explore a'], ['stories', '.s-stories a'], ['watch', '.screenpic'], ['photos', '.s-photos button'], ['listen', '.s-listen button'], ['timeline', '.time-now'], ['calendar', '.s-calendar button'], ['map', '.map-box'],
        ['architecture', '.arch-stage'], ['music', '.music-text h1'], ['food', '.dish'], ['clothing', '.panel.on'], ['language', '.s-language button'], ['script', '.s-script button'], ['play', '.game'], ['play/memory', '.mcard'], ['play/puzzle', '.jig button'], ['play/order', '.order-opts button'], ['play/match', '.match-b button'],
        ['quiz', '.opts button'], ['guides', '.s-guides button, .s-guides a'], ['connections', '.s-connections a, .s-connections button'], ['search', 'input'], ['about', '.s-about h1'], ['credits', '.creditsp'], ['credits/photos', '.cr-photos li']].map(([r, sel]) => ({ r, sel })),
      ...k.categories.map(c => ({ r: `category/${c.id}`, sel: `.s-category a[href^="#/topic/"]` })),
      ...k.entities.map(e => ({ r: `topic/${e.id}`, sel: '.tp-head h1', topic: e.id, extra: async page => {
        if (!(await page.$eval('.tp-head h1', n => n.textContent))) throw new Error('empty title');
        await page.waitForSelector('.tp-pic img, .tp-pic canvas', { timeout: 8000 }); await loaded('.tp-pic img, .tp-pic canvas')(page);
        const n = (await page.$$('.tp-tabs button')).length;
        for (let i = 0; i < n; i++) { await page.evaluate(x => document.querySelectorAll('.tp-tabs button')[x].click(), i); await page.waitForFunction(x => document.querySelectorAll('.tp-tabs button')[x]?.getAttribute('aria-selected') === 'true' && document.querySelector('.tp-body')?.textContent.trim(), { timeout: 4000 }, i); }
      } })),
      ...k.stories.map(s => ({ r: `story/${s.id}`, sel: '.story .scene.on', story: s.id, extra: async page => {
        await page.waitForSelector('.story audio', { timeout: 8000 });
        const ok = await page.$eval('.story audio', a => new Promise(r => { const t = setTimeout(() => r(false), 8000); const f = () => { if (a.currentTime > .1) { clearTimeout(t); r(true); } else setTimeout(f, 60); }; f(); }));
        if (!ok) throw new Error('narration did not play ' + await page.$eval('.story audio', a => JSON.stringify({ paused: a.paused, ready: a.readyState, net: a.networkState, err: a.error?.code, hidden: document.hidden, src: a.src.slice(-50) })));
      } })),
    ];
    // VERIFY_ONLY=<route part> repeats a few routes on the existing build.
    if (process.env.VERIFY_ONLY) jobs.splice(0, jobs.length, ...jobs.filter(j => process.env.VERIFY_ONLY.split(',').some(x => j.r.includes(x))));
    const worker = async () => {
      const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport({ width: 1920, height: 1080 }); let at = '';
      page.on('console', m => { if (m.type() === 'error') result.consoleErrors.push(`${at}: ${m.text()}`.slice(0, 300)); }); page.on('pageerror', e => result.consoleErrors.push(`${at}: ${e.message}`.slice(0, 300)));
      await page.setRequestInterception(true); page.on('request', q => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) { result.failures.push(`${at}: outside request ${q.url()}`.slice(0, 200)); q.abort(); } else q.continue(); });
      await page.goto(`${base}?quality=low#/about`, { waitUntil: 'load' }); await page.waitForSelector('.s-about');
      for (let j; (j = jobs.shift());) { at = j.r;
        try { await page.evaluate(r => { location.hash = '#/' + r; }, j.r); await page.waitForFunction((r) => location.hash === '#/' + r, {}, j.r); await page.waitForSelector(j.sel, { timeout: 10000 });
          // The screen is keyed by its route, so wait until the previous topic has left before reading it.
          if (j.topic) await page.waitForFunction(t => document.querySelector(`.tp-acts a[href="#/connections/${t}"]`), { timeout: 8000 }, j.topic);
          await j.extra?.(page); result.routesVisited++; if (j.topic) result.tested.push(j.topic); if (j.story) result.storiesPlayed++; }
        catch (e) { result.failures.push(`${j.r}: ${e.message.slice(0, 160)}`); } }
      await page.close();
    };
    try { await Promise.all(Array.from({ length: 4 }, worker)); } finally { await browser.close(); srv.close(); }
    result.ok = !result.failures.length && !result.missingFiles.length && !result.consoleErrors.length;
    writeJSON(path.join(P.build, 'verify.json'), result);
    console.log(`  ${result.routesVisited} routes ok, ${result.tested.length}/${k.entities.length} topics, ${result.storiesPlayed}/${k.stories.length} stories, ${result.failures.length} failures, ${result.missingFiles.length} missing files, ${result.consoleErrors.length} console errors`);
    [...result.failures, ...result.missingFiles, ...result.consoleErrors].slice(0, 20).forEach(x => console.log('   ✗ ' + x));
    return result;
  });
}
