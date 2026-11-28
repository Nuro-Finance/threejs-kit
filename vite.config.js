import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 6000, // rapier3d-compat inlines its physics WASM, so the kit chunk is about 5 MB (1.9 MB gzipped)
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        walk: resolve(import.meta.dirname, 'examples/01-walk/index.html'),
        quest: resolve(import.meta.dirname, 'examples/02-quest/index.html'),
      },
    },
  },
  esbuild: { target: 'es2022' },
  optimizeDeps: { esbuildOptions: { target: 'es2022' } },
});
