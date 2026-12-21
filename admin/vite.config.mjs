// Development-only content administration console. Not part of the kiosk build.
// Serves the repository's research/, manifests/, reports/ and build/ folders read-only under /repo/.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ALLOWED = ['research', 'manifests', 'reports', 'build', 'content', 'public/media'];
export default defineConfig({
  root: path.join(root, 'admin'),
  plugins: [react(), {
    name: 'repo-readonly',
    configureServer(server) {
      server.middlewares.use('/repo/', (req, res, next) => {
        const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
        const file = path.resolve(root, rel);
        if (!ALLOWED.some(a => file.startsWith(path.join(root, a) + path.sep)) || !fs.existsSync(file)) { res.statusCode = 404; return res.end('not found'); }
        res.setHeader('content-type', file.endsWith('.json') ? 'application/json' : file.endsWith('.svg') ? 'image/svg+xml' : 'text/plain; charset=utf-8');
        fs.createReadStream(file).pipe(res);
      });
    },
  }],
  server: { port: 5174, host: '127.0.0.1' },
});
