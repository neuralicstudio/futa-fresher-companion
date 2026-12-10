import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { isAnnouncementsRequest, isCacheablePublicApi, isMapPhotoRequest } from './sw-matchers';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'LUTA · FUTA Fresher Companion',
        short_name: 'LUTA',
        description: 'Navigate FUTA, find the right people and places, get verified campus info.',
        theme_color: '#0B0B0D',
        background_color: '#0B0B0D',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2,webp,jpg}'],
        globIgnores: ['images/sabi/full/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Full-resolution campus map photos: cache on demand as the user explores.
            urlPattern: isMapPhotoRequest,
            handler: 'CacheFirst',
            options: {
              cacheName: 'campus-map-photos',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Announcements: freshness matters most, fall back to cache when offline/slow.
            // The matchers come from sw-matchers.ts: Workbox copies them as text (see that file).
            urlPattern: isAnnouncementsRequest,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-announcements',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
          {
            // Everything else public (departments, lecturers, buildings...): show cache, refresh quietly.
            urlPattern: isCacheablePublicApi,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'api-reference',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          // TODO (Maps/GIS): add a CacheFirst rule for map tiles limited to the FUTA area.
        ],
      },
    }),
  ],
  server: {
    proxy: { '/api': 'http://localhost:8000' },
  },
});