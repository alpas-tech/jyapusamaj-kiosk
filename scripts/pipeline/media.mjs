// assets:generate: SVG reconstruction illustrations (labelled as such). Narration, subtitles and films are
// produced by production.mjs + tools/*.py (the earlier macOS `say` audio and slideshow video stages were retired).
// All stages are idempotent: outputs are keyed by a content hash recorded in the manifests.
import fs from 'node:fs';
import path from 'node:path';
import { P, readJSON, writeJSON, writeText, stage, sentences, hash, rel } from '../lib/common.mjs';
import { illustrate } from '../lib/illustrate.mjs';

const ents = () => readJSON(path.join(P.build, 'entities.json'));
const storiesList = () => readJSON(path.join(P.build, 'stories.json'));
const ILL = path.join(P.media, 'illustrations');

export function assets() {
  return stage('assets:generate', () => {
    const list = ents(); const stories = storiesList();
    const manifest = []; const hotspots = {};
    const art = { provenance: 'generated-artistic-reconstruction', generator: 'scripts/lib/illustrate.mjs', license: 'Project-generated; no third-party imagery' };
    for (const e of list) {
      const { svg, hotspots: hs } = illustrate({ ...e.visual, title: e.title.en, text: e.title.new || e.title.ne, id: e.id });
      const file = path.join(ILL, `${e.id}.svg`);
      writeText(file, svg);
      hotspots[e.id] = hs;
      manifest.push({ id: `ill-${e.id}`, entityId: e.id, kind: 'illustration', file: rel(file), template: e.visual.template, hash: hash(svg), ...art });
    }
    for (const s of stories) {
      const e = list.find(x => x.id === s.entityId);
      for (const sc of s.scenes) {
        const { svg } = illustrate({ template: sc.visual, palette: s.palette, features: [], title: `${s.title}: ${sc.heading}`, text: e.title.new || e.title.ne });
        const file = path.join(ILL, 'scenes', `${s.id}-${sc.n}.svg`);
        writeText(file, svg);
        manifest.push({ id: `scene-${s.id}-${sc.n}`, entityId: s.entityId, storyId: s.id, kind: 'story-scene', file: rel(file), template: sc.visual, hash: hash(svg), ...art });
      }
    }
    // remove orphaned generated files
    const keep = new Set(manifest.map(m => path.join(P.public, '..', m.file)));
    for (const dir of [ILL, path.join(ILL, 'scenes')]) if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f); if (f.endsWith('.svg') && !keep.has(full)) fs.rmSync(full);
    }
    const fonts = fs.readdirSync(path.join(P.public, 'fonts')).filter(f => f.endsWith('.ttf')).map(f => ({ id: `font-${f}`, kind: 'font', file: `public/fonts/${f}`, provenance: 'third-party', license: 'SIL Open Font License 1.1 (public/fonts/OFL.txt)', source: 'https://github.com/google/fonts' }));
    writeJSON(path.join(P.build, 'hotspots.json'), hotspots);
    writeJSON(path.join(P.manifests, 'ASSET_MANIFEST.json'), { count: manifest.length + fonts.length, illustrations: manifest.filter(m => m.kind === 'illustration').length, sceneIllustrations: manifest.filter(m => m.kind === 'story-scene').length, assets: [...manifest, ...fonts] });
    console.log(`  ${manifest.length} generated SVGs, ${fonts.length} fonts`);
  });
}
