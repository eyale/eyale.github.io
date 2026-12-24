import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://eyale.github.io',
  // Keeps the public URLs: /pages/coords.html, /uk/index.html
  build: { format: 'preserve' },
  // Astro 7 defaults to 'jsx', which drops spaces between inline elements
  compressHTML: true,
  // Keeps -webkit-backdrop-filter for older Safari
  vite: { build: { cssTarget: ['safari15', 'chrome100', 'firefox100'] } },
});
