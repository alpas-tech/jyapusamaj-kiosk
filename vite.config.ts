import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// LINK_MEDIA=1 (local test builds on a full disk): public/ is copied without media/, and dist/media is a link to
// public/media instead of a 3+ GB copy. Release and Netlify builds copy everything as before.
const LINK = process.env.LINK_MEDIA === '1';
const linkMedia = () => ({
  name: 'link-media',
  closeBundle() {
    if (!LINK) return;
    for (const f of fs.readdirSync('public')) if (f !== 'media') fs.cpSync(path.join('public', f), path.join('dist', f), { recursive: true });
    fs.rmSync('dist/media', { recursive: true, force: true }); fs.symlinkSync(path.resolve('public/media'), 'dist/media', 'dir');
  },
});

// Relative base so the built kiosk runs from any folder or file server, fully offline.
export default defineConfig({
  base: './',
  plugins: [react(), linkMedia()],
  build: { outDir: 'dist', copyPublicDir: !LINK, assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  server: { port: 5173 },
});
