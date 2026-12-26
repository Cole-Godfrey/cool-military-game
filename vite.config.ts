import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// link previews need the full address of the picture. set SITE to where the game will live, vercel fills in its own
const { SITE, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env, site = SITE ?? (vercel ? `https://${vercel}` : '');

export default defineConfig({
  base: './',
  plugins: [preact(), { name: 'site', transformIndexHtml: html => html.replaceAll('%SITE%', site) }],
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/raw/**', '**/tmp/**'] } },
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, license: { fileName: 'licenses.txt' } },
});
