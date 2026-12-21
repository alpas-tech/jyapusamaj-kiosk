import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the built kiosk runs from any folder or file server, fully offline.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  server: { port: 5173 },
});
