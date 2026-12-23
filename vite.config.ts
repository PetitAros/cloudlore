import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so dist/ works from any folder or sub-path (GitHub Pages, etc.).
  base: './',
  // The generated item list is bundled in (~600 KB, ~110 KB gzipped). That's fine for this game.
  build: { chunkSizeWarningLimit: 1000 },
});
