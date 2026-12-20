import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three-vendor';
          }
          if (id.includes('core/intro-cinematic')) {
            return 'intro-cinematic';
          }
          const m = id.match(/sectors\/(sector-[a-z0-9-]+)\.ts/);
          if (m) {
            return m[1];
          }
          return undefined;
        }
      }
    }
  }
});
