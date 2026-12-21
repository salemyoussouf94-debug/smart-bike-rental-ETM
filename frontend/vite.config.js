
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',

      devOptions: {
        enabled: false,
      },

      includeAssets: [
        'offline.html',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/maskable-512.png',
      ],

      manifest: {
        id: '/',
        name: 'Smart Bike Rental',
        short_name: 'SmartBike',
        description: 'Smart Bike Rental System - GIU Cairo',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: '#B8812A',
        background_color: '#F7F5F0',

        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        globPatterns: [
          '**/*.{js,css,html,png,svg,ico,woff,woff2}',
        ],

        cleanupOutdatedCaches: true,

        runtimeCaching: [
          {
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/,
            handler: 'StaleWhileRevalidate',
            method: 'GET',
            options: {
              cacheName: 'smartbike-map-tiles',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 100, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
        ],

        navigateFallback: 'index.html',

        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/offline\.html$/,
        ],
      },
    }),
  ],
})
