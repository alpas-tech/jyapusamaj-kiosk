// Shared helpers for the research-to-production pipeline.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const P = {
  research: path.join(ROOT, 'research'),
  staging: path.join(ROOT, 'research/staging'),
  content: path.join(ROOT, 'content'),
  topics: path.join(ROOT, 'content/topics'),
  manifests: path.join(ROOT, 'manifests'),
  reports: path.join(ROOT, 'reports'),
  public: path.join(ROOT, 'public'),
  data: path.join(ROOT, 'public/data'),
  media: path.join(ROOT, 'public/media'),
  build: path.join(ROOT, 'build'), // intermediate pipeline state (gitignored)
};

export const CATEGORY_ORDER = [
  'history', 'jyapu-community', 'community-institutions', 'festivals', 'food', 'clothing',
  'architecture', 'heritage-sites', 'arts', 'craftsmanship', 'music', 'instruments', 'dances',
  'rituals', 'spirituality', 'language', 'scripts', 'agriculture', 'folklore', 'cultural-preservation',
];

export const readJSON = (f, fallback = undefined) => {
  if (!fs.existsSync(f)) { if (fallback !== undefined) return fallback; throw new Error(`missing ${f}`); }
  return JSON.parse(fs.readFileSync(f, 'utf8'));
};
export const writeJSON = (f, data) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const next = JSON.stringify(data, null, 2) + '\n';
  // idempotent: don't touch unchanged files
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === next) return false;
  fs.writeFileSync(f, next);
  return true;
};
export const writeText = (f, text) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === text) return false;
  fs.writeFileSync(f, text);
  return true;
};
export const walk = (d, ext = '.json') => !fs.existsSync(d) ? [] :
  fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() || (e.isSymbolicLink() && fs.statSync(path.join(d, e.name)).isDirectory()) ? walk(path.join(d, e.name), ext) : e.name.endsWith(ext) ? [path.join(d, e.name)] : []).sort();
export const hash = s => crypto.createHash('sha1').update(typeof s === 'string' ? s : JSON.stringify(s)).digest('hex').slice(0, 12);
export const rel = f => path.relative(ROOT, f);

export function loadEntities() {
  return walk(P.topics).map(f => ({ ...readJSON(f), _file: rel(f) }));
}

/** Merge all research/staging/<kind>-<domain>.json arrays. */
export function loadStaging(kind) {
  return walk(P.staging).filter(f => path.basename(f).startsWith(kind + '-')).flatMap(f => {
    const domain = path.basename(f, '.json').slice(kind.length + 1);
    try {
      const arr = readJSON(f);
      return (Array.isArray(arr) ? arr : []).map(x => ({ ...x, _domain: domain }));
    } catch (e) { console.warn(`! could not parse ${rel(f)}: ${e.message}`); return []; }
  });
}

export const isPublished = e => e.status === 'published';
export const stage = (name, fn) => {
  const t = Date.now();
  console.log(`\n▶ ${name}`);
  const r = fn();
  const done = v => { console.log(`✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`); return v; };
  return r instanceof Promise ? r.then(done) : done(r);
};
export const sentences = text => (text || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [];
