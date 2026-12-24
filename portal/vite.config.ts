import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The portal's own screens (sign-in, the frame, the Desk and the Studio). The Lens is not built here:
// the server gives out the Lens's own index.html, untouched, inside the frame.
export default defineConfig({
  root: 'web',
  plugins: [react()],
  css: { transformer: 'lightningcss' },
  build: {
    outDir: '../dist/web',
    emptyOutDir: true,
    cssMinify: 'lightningcss',
    target: ['es2020', 'safari15'],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:5000',
      '/lens-app': 'http://127.0.0.1:5000',
      '/p': 'http://127.0.0.1:5000',
    },
  },
});
