// Tiny static server with HTTP Range, shared by the QA scripts.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.ttf': 'font/ttf', '.otf': 'font/otf', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
export const chromePath = () => ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
export function serve(dir) { return new Promise(res => { const s = http.createServer((q, r) => {
  let f = path.join(dir, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(dir)) { r.writeHead(403); return r.end(); } if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const size = fs.statSync(f).size, h = { 'content-type': T[path.extname(f)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' }; const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
  if (m) { const a = +m[1], b = m[2] ? Math.min(+m[2], size - 1) : size - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
  r.writeHead(200, { ...h, 'content-length': size }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); }); }
