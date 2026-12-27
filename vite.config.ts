import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps every asset URL relative, so the same build works at a
// GitHub Pages project subpath (https://user.github.io/repo/) or at a root
// domain. Routing uses the URL hash, so nested routes never hit the server.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    // React, the score reader and the catalog share the main bundle (~0.5 MB).
    // Learn and the piece-specific lesson suggestions load on demand.
    chunkSizeWarningLimit: 650,
  },
});
