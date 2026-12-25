// media:qr — scannable codes for every cited source and every media source page.
// The kiosk never goes online: the visitor scans the code with their own phone to open the original
// article, archive record or licence page. Codes are drawn at build time into small local SVG files.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import QRCode from 'qrcode';
import { P, readJSON, writeJSON, stage } from '../lib/common.mjs';

export const qrFile = url => `media/qr/${createHash('sha1').update(url).digest('hex').slice(0, 12)}.svg`;
const ok = u => typeof u === 'string' && /^https:\/\/[^\s]+$/.test(u) && u.length <= 600;

export function qr() {
  return stage('media:qr', async () => {
    const urls = new Set();
    for (const s of readJSON(path.join(P.research, 'SOURCE_REGISTRY.json')).sources) if (ok(s.url)) urls.add(s.url);
    for (const r of Object.values(readJSON(path.join(P.build, 'photos.json'), { photos: {} }).photos)) if (ok(r.sourceUrl)) urls.add(r.sourceUrl);
    for (const f of fs.readdirSync(P.staging).filter(f => /^(video|audio)-.*\.json$/.test(f))) for (const r of readJSON(path.join(P.staging, f))) if (ok(r.sourceUrl)) urls.add(r.sourceUrl);
    // the visitor's-language Wikipedia article for cited English Wikipedia sources (scripts/media/langlinks.mjs)
    for (const v of Object.values(readJSON(path.join(P.staging, 'wikipedia-langlinks.json'), { articles: {} }).articles)) for (const l of Object.values(v)) if (ok(l.url)) urls.add(l.url);
    // the Jyapu Samaj Museum's own online record of every collection object (scripts/media/jyapu-museum.mjs)
    const col = readJSON(path.join(P.content, 'collection/objects.json'), { objects: [] });
    if (ok(col.source?.url)) urls.add(col.source.url); for (const o of col.objects) if (ok(o.sourceUrl)) urls.add(o.sourceUrl);
    const dir = path.join(P.public, 'media/qr'); fs.mkdirSync(dir, { recursive: true });
    const map = {}; let made = 0;
    for (const u of [...urls].sort()) {
      const f = qrFile(u); const out = path.join(P.public, f); map[u] = f;
      if (fs.existsSync(out)) continue;
      // dark on a white tile in every theme: phone scanners need the contrast
      const svg = await QRCode.toString(u, { type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#111111', light: '#ffffff' } });
      fs.writeFileSync(out, svg); made++;
    }
    const keep = new Set(Object.values(map).map(f => path.basename(f)));
    for (const f of fs.readdirSync(dir)) if (!keep.has(f)) fs.rmSync(path.join(dir, f));
    writeJSON(path.join(P.build, 'qr.json'), map);
    console.log(`  ${urls.size} source pages, ${made} new codes`);
  });
}
