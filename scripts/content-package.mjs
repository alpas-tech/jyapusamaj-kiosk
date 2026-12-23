#!/usr/bin/env node
// Signed content packages for the Android kiosk (docs/CONTENT_UPDATE_GUIDE.md).
//
//   node scripts/content-package.mjs keygen                     create the signing key (once)
//   node scripts/content-package.mjs build [options]            dist/ -> build/content-package/newa-content-<version>/
//        --version 2026.12.21   version name (default: today, with -2, -3 ... when that folder exists)
//        --dist DIR             web build to package (default: dist)
//        --out DIR              parent folder, for example a USB drive (default: build/content-package)
//        --min-app N            lowest Android versionCode that may install it (default: 1)
//        --since DIR|FILE       leave out files that this earlier package (or its manifest.json) already has
//        --no-films             leave out the rendered story films (build the data with KIOSK_FILMS=none first)
//        --webp-only            leave out JPEG photo derivatives that have a WebP twin (the kiosk WebView shows the WebP)
//        --key FILE             private key (default: android/keys/content-signing.private.pem)
//   node scripts/content-package.mjs verify DIR [--partial]     check signature and every hash
//
// Layout: manifest.json, manifest.sig, objects/ab/<sha256>. Each content is stored once. On the same disk files
// under media/ are hard-linked, so a package needs almost no extra space; elsewhere they are copied and an interrupted
// copy can be repeated.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const KEY = path.join(ROOT, 'android/keys/content-signing.private.pem');
const PUB = path.join(ROOT, 'android/app/src/main/res/raw/content_signing_public.pem');
const PRODUCT = 'org.jyapusamaj.newa.content';
const VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

const [cmd, ...rest] = process.argv.slice(2);
const opt = {}, args = [];
const FLAGS = new Set(['partial', 'force', 'no-films', 'webp-only']);
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) { args.push(rest[i]); continue; }
  const k = rest[i].slice(2);
  opt[k] = FLAGS.has(k) ? true : rest[++i];
  if (opt[k] === undefined) die(`--${k} needs a value`);
}
function die(msg) { console.error(msg); process.exit(1); }
const mb = n => `${(n / 1048576).toFixed(1)} MB`;
const objectPath = (dir, sha) => path.join(dir, 'objects', sha.slice(0, 2), sha);
const hashFile = async f => { const h = crypto.createHash('sha256'); await pipeline(fs.createReadStream(f, { highWaterMark: 1 << 20 }), h); return h.digest('hex'); };
const safePath = p => p.length > 0 && p.length <= 512 && !/[\x00-\x1f\x7f\\:%]/.test(p) && p.split('/').every(s => s && s !== '.' && s !== '..');

function keygen() {
  const out = path.resolve(opt.key ?? KEY);
  if (fs.existsSync(out)) die(`${out} already exists. A new key means every kiosk needs a new APK; move the old key away first if you really want that.`);
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });
  fs.writeFileSync(out, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
  const pub = opt.pub ? path.resolve(opt.pub) : PUB;
  fs.mkdirSync(path.dirname(pub), { recursive: true });
  // Existing public keys stay trusted, which allows key rotation. Remove old blocks by hand when they are retired.
  fs.appendFileSync(pub, publicKey.export({ type: 'spki', format: 'pem' }));
  console.log(`private key: ${out}  (keep a backup offline; never commit it)\npublic key:  ${pub}  (compiled into the APK; commit it and rebuild the app)`);
}

// Figures for the admin dashboard, read from what the pipeline already produces. A missing file simply leaves its figures out.
function coverage(dist) {
  const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  const man = n => read(path.join(ROOT, 'manifests', n));
  const k = read(path.join(dist, 'data/knowledge.json'));
  const c = {};
  if (k) {
    const topics = k.entities ?? [];
    const has = lang => topics.filter(e => e.i18n?.[lang]?.summary).length;
    const voiced = lang => topics.filter(e => e.voice?.[lang]).length;
    c.research = { topics: topics.length, sources: k.sources?.length ?? 0, stories: k.stories?.length ?? 0, quiz: k.quiz?.length ?? 0,
      vocabulary: k.vocab?.length ?? 0, timeline: k.timeline?.length ?? 0, contentVersion: k.contentVersion ?? null };
    // "draft" counts translations that still carry a draft / needs-review status
    const draft = lang => topics.filter(e => e.i18n?.[lang]?.summary && /draft|review|machine/i.test(e.i18n[lang].status ?? '')).length;
    c.translation = { topics: topics.length, en: topics.length, ne: has('ne'), new: has('new'), neDraft: draft('ne'), newDraft: draft('new') };
    c.narration = { topics: topics.length, en: voiced('en'), ne: voiced('ne'), new: voiced('new') };
    c.reviewNotice = k.notice ?? '';
  }
  // language packs that passed the coverage gate: the kiosk settings offer them as starting languages
  const names = read(path.join(ROOT, 'content/i18n/languages.json'))?.languages ?? [];
  c.languages = (read(path.join(dist, 'data/packs/index.json'))?.packs ?? []).filter(p => p.offered).map(p => ({ code: p.code, name: names.find(l => l.code === p.code)?.name ?? p.code, version: p.version, review: p.review }));
  const pub = man('CONTENT_MANIFEST.json'); if (pub) c.researchTotal = pub.entities;
  const media = man('MEDIA_COVERAGE_REPORT.json');
  if (media?.totals) c.media = { topicsWithPhoto: media.totals.authenticPhoto, storiesWithFilm: media.totals.storiesWithFilm };
  return c;
}

function library(files) {
  const n = { films: 0, videos: 0, photos: 0, narration: 0, recordings: 0, illustrations: 0, subtitles: 0 };
  for (const { path: p } of files) {
    if (p.endsWith('.vtt')) n.subtitles++;
    else if (/^media\/films\/.*\.(mp4|webm)$/.test(p)) n.films++;
    else if (/^media\/video\/.*\.(mp4|webm)$/.test(p)) n.videos++;
    else if (/^media\/photos\/.*-master\.(jpg|webp)$/.test(p)) n.photos += p.endsWith('.jpg') ? 1 : 0;
    else if (/^media\/narration\/.*\.(m4a|ogg|mp3)$/.test(p)) n.narration++;
    else if (/^media\/recordings\/.*\.(m4a|ogg|mp3)$/.test(p)) n.recordings++;
    else if (/^media\/illustrations\//.test(p)) n.illustrations++;
  }
  return n;
}

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(dir, base), { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    const isDir = e.isDirectory() || (e.isSymbolicLink() && fs.statSync(path.join(dir, rel)).isDirectory()); // the test build links media/
    if (isDir) out.push(...walk(dir, rel));
    else if (e.isFile() && rel !== 'sw.js') out.push(rel); // the service worker is for the browser version only
  }
  return out;
}

async function build() {
  const dist = path.resolve(opt.dist ?? path.join(ROOT, 'dist'));
  if (!fs.existsSync(path.join(dist, 'index.html'))) die(`${dist} has no index.html. Run \`npm run build\` first.`);
  const keyFile = path.resolve(opt.key ?? KEY);
  if (!fs.existsSync(keyFile)) die(`No signing key at ${keyFile}. Run \`node scripts/content-package.mjs keygen\` once.`);
  const key = crypto.createPrivateKey(fs.readFileSync(keyFile));
  const parent = path.resolve(opt.out ?? path.join(ROOT, 'build/content-package'));
  const complete = v => fs.existsSync(path.join(parent, `newa-content-${v}`, 'manifest.sig'));
  let version = opt.version;
  if (!version) {
    const today = new Date().toISOString().slice(0, 10).replaceAll('-', '.');
    version = today;
    for (let i = 2; complete(version); i++) version = `${today}-${i}`;
  }
  if (!VERSION_RE.test(version) || version.includes('..')) die('The version may contain letters, digits, dot, dash and underscore only.');
  const out = path.join(parent, `newa-content-${version}`);
  if (complete(version)) die(`${out} is already complete. Choose another --version.`);
  const minApp = Number(opt['min-app'] ?? 1);
  if (!Number.isInteger(minApp) || minApp < 1) die('--min-app must be a whole number');

  const skip = new Set();
  if (opt.since) {
    const f = fs.statSync(opt.since).isDirectory() ? path.join(opt.since, 'manifest.json') : opt.since;
    for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).files) skip.add(e.sha256);
  }

  // Device profiles: what is left out must also be absent from the data, or the kiosk would offer missing files.
  const noFilms = !!opt['no-films'], webpOnly = !!opt['webp-only'];
  if (noFilms && fs.readFileSync(path.join(dist, 'data/knowledge.json'), 'utf8').includes('"media/films/'))
    die('--no-films: the data still lists the films. Rebuild with `KIOSK_FILMS=none node scripts/run.mjs content:integrate && npm run build`.');
  const leaveOut = rel => (noFilms && rel.startsWith('media/films/')) ||
    (webpOnly && /^media\/photos\/.+-(small|large|master)\.jpg$/.test(rel) && fs.existsSync(path.join(dist, rel.replace(/\.jpg$/, '.webp'))));

  fs.mkdirSync(out, { recursive: true });
  const files = [], stored = new Set(); let profileOut = 0;
  let total = 0, bytes = 0, linked = 0, copied = 0, omitted = 0;
  for (const rel of walk(dist).sort()) {
    if (!safePath(rel)) die(`Unsupported file name: ${rel}`);
    if (leaveOut(rel)) { profileOut++; continue; }
    const src = path.join(dist, rel);
    const sha = await hashFile(src);
    const size = fs.statSync(src).size;
    files.push({ path: rel, size, sha256: sha });
    total += size;
    if (stored.has(sha)) continue;
    stored.add(sha);
    if (skip.has(sha)) { omitted++; continue; }
    bytes += size;
    const dst = objectPath(out, sha);
    if (fs.existsSync(dst) && fs.statSync(dst).size === size && await hashFile(dst) === sha) continue; // resumed run
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.rmSync(dst, { force: true });
    // Shell and data are small and rewritten often: a hard link would change together with dist/, so they are always copied.
    const link = rel.startsWith('media/');
    try { if (!link) throw 0; fs.linkSync(src, dst); linked++; } catch {
      await pipeline(fs.createReadStream(src), fs.createWriteStream(`${dst}.part`));
      fs.renameSync(`${dst}.part`, dst); copied++;
    }
  }
  const manifest = Buffer.from(JSON.stringify({
    format: 1, product: PRODUCT, version, created: new Date().toISOString(), minAppVersion: minApp,
    totalBytes: total, fileCount: files.length, partial: skip.size > 0, profile: { films: !noFilms, jpegPhotos: !webpOnly }, coverage: { ...coverage(dist), library: library(files) }, files,
  }));
  fs.writeFileSync(path.join(out, 'manifest.json'), manifest);
  fs.writeFileSync(path.join(out, 'manifest.sig'), crypto.sign('sha256', manifest, key).toString('base64') + '\n'); // last: marks it complete
  if (!publicKeys().some(p => crypto.verify('sha256', manifest, p, crypto.sign('sha256', manifest, key))))
    console.warn('WARNING: this key does not match the public key compiled into the app; kiosks will refuse the package.');
  console.log(`${out}\n  version ${version}: ${files.length} files (${mb(total)}), ${stored.size} distinct, package size ${mb(bytes)}`);
  console.log(`  ${linked} hard-linked, ${copied} copied, ${omitted} left out because of --since, ${profileOut} left out by the profile`);
}

function publicKeys() {
  const f = opt.pub ? path.resolve(opt.pub) : PUB;
  if (!fs.existsSync(f)) return [];
  return (fs.readFileSync(f, 'utf8').match(/-----BEGIN PUBLIC KEY-----[^-]+-----END PUBLIC KEY-----/g) ?? []).map(p => crypto.createPublicKey(p));
}

async function verify() {
  const dir = path.resolve(args[0] ?? die('verify needs a package folder'));
  const raw = fs.readFileSync(path.join(dir, 'manifest.json'));
  const sig = Buffer.from(fs.readFileSync(path.join(dir, 'manifest.sig'), 'utf8').trim(), 'base64');
  if (!publicKeys().some(k => crypto.verify('sha256', raw, k, sig))) die('BAD SIGNATURE');
  const m = JSON.parse(raw), seen = new Set(); let bad = 0, missing = 0;
  for (const e of m.files) {
    if (!safePath(e.path)) { bad++; console.error(`unsafe path: ${e.path}`); }
    if (seen.has(e.sha256)) continue;
    seen.add(e.sha256);
    const f = objectPath(dir, e.sha256);
    if (!fs.existsSync(f)) { missing++; if (!opt.partial && !m.partial) console.error(`missing: ${e.path}`); continue; }
    if (fs.statSync(f).size !== e.size || await hashFile(f) !== e.sha256) { bad++; console.error(`damaged: ${e.path}`); }
  }
  const partialOk = opt.partial || m.partial;
  console.log(`version ${m.version}: signature ok, ${m.files.length} files, ${seen.size} distinct, ${bad} damaged, ${missing} missing${m.partial ? ' (update package: the kiosk must already have these)' : ''}`);
  if (bad || (missing && !partialOk)) process.exit(1);
}

const run = { keygen, build, verify }[cmd];
if (!run) die('usage: content-package.mjs keygen | build | verify DIR   (see the header of this file)');
await run();
