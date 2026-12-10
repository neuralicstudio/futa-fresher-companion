import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Single-file build for sharing: one HTML with inlined JS, CSS and images.
// Not the shipped PWA build — see scripts/build-single.mjs.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    // Present only so `virtual:pwa-register` resolves. Registration is skipped
    // in single-file mode (service workers cannot run from file://).
    VitePWA({ injectRegister: null, manifest: false }),
  ],
  build: {
    outDir: 'dist-single',
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
});
