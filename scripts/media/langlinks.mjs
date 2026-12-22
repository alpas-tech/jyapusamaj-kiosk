#!/usr/bin/env node
// Wikipedia articles in the visitor's language, for every cited English Wikipedia source.
//   node scripts/media/langlinks.mjs
// Uses the official MediaWiki API (prop=langlinks), 50 titles per request, one request at a time.
// The result is saved to research/staging/wikipedia-langlinks.json so the pipeline itself never goes online.
// These are further reading, not the cited source: another language's article is a different text, and the
// kiosk says so ("Wikipedia in Español"), next to the code for the source that was actually cited.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const UA = 'NewaHeritageKioskBuilder/1.0 (offline museum kiosk; media curation tool)';
// kiosk language → Wikipedia edition (+ script variant path for Chinese)
const WANT = { new: 'new', ne: 'ne', hi: 'hi', es: 'es', fr: 'fr', it: 'it', ja: 'ja', pt: 'pt', 'zh-Hans': 'zh', 'zh-Hant': 'zh', de: 'de', ko: 'ko', ru: 'ru', ar: 'ar', nl: 'nl', id: 'id', vi: 'vi', th: 'th', bn: 'bn' };
const VARIANT = { 'zh-Hans': 'zh-cn', 'zh-Hant': 'zh-tw' };

const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/SOURCE_REGISTRY.json')));
const urlOf = new Map(); // article title → the exact URL the source registry cites (several URLs may share a title)
for (const u of reg.sources.map(s => s.url).filter(u => /^https:\/\/en\.wikipedia\.org\/wiki\//.test(u ?? ''))) {
  const t = decodeURIComponent(u.replace('https://en.wikipedia.org/wiki/', '').split('#')[0]).replace(/_/g, ' ');
  urlOf.set(t, [...(urlOf.get(t) ?? []), u]);
}
const titles = [...urlOf.keys()];

const out = {}; const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50); let cont = {};
  do {
    const u = new URL('https://en.wikipedia.org/w/api.php');
    Object.entries({ action: 'query', format: 'json', formatversion: 2, prop: 'langlinks', lllimit: 'max', llprop: 'url', redirects: 1, titles: batch.join('|'), ...cont }).forEach(([k, v]) => u.searchParams.set(k, v));
    let j;
    for (let a = 0; a < 5; a++) { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (r.ok) { j = await r.json(); break; } await sleep(2000 * (a + 1)); }
    if (!j) throw new Error('Wikipedia API unavailable; nothing written');
    const back = new Map(); for (const n of j.query.normalized ?? []) back.set(n.to, n.from); for (const n of j.query.redirects ?? []) back.set(n.to, back.get(n.from) ?? n.from);
    for (const p of j.query.pages) {
      const key = back.get(p.title) ?? p.title; out[key] ??= {};
      for (const l of p.langlinks ?? []) for (const [kl, wl] of Object.entries(WANT)) if (l.lang === wl) {
        const href = VARIANT[kl] ? `https://zh.wikipedia.org/${VARIANT[kl]}/${encodeURIComponent(l.title.replace(/ /g, '_'))}` : l.url;
        out[key][kl] = { title: l.title, url: href };
      }
    }
    cont = j.continue ?? null; await sleep(1000);
  } while (cont);
}
const file = path.join(ROOT, 'research/staging/wikipedia-langlinks.json');
fs.writeFileSync(file, JSON.stringify({ _note: 'Other-language Wikipedia articles for cited English Wikipedia sources (MediaWiki langlinks). Further reading only; not the cited text.', fetched: new Date().toISOString().slice(0, 10), articles: Object.fromEntries(titles.flatMap(t => urlOf.get(t).map(u => [u, out[t] ?? {}]))) }, null, 1));
const n = Object.values(out).reduce((a, x) => a + Object.keys(x).length, 0);
console.log(`${titles.length} articles, ${n} other-language versions → ${path.relative(ROOT, file)}`);
