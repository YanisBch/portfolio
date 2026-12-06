import { defineConfig } from 'vite';

export default defineConfig({
  // chemins relatifs : le dossier dist/ fonctionne tel quel sur GitHub Pages,
  // quel que soit le nom du dépôt
  base: './',
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 800,
  },
  test: {
    environment: 'node',
  },
});
