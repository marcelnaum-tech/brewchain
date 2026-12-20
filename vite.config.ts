import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'brewchain-dev-csp',
      apply: 'serve',
      transformIndexHtml(html) {
        // Allow Vite React Fast Refresh inline preamble & HMR WebSocket in local dev only;
        // production dist/index.html keeps strict `script-src 'self'`.
        return html
          .replace("script-src 'self';", "script-src 'self' 'unsafe-inline';")
          .replace("connect-src 'self'", "connect-src 'self' ws: http:");
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Brewchain – Hobbybrau-App',
        short_name: 'Brewchain',
        description:
          'Unabhängige, offline-fähige Hobbybrau-App (kompatibel mit Grainfather G30 & Speidel Braumeister 10L): Rezept-Rechner, Brautag-Assistent, Gärtracking, Wasserchemie & Lager.',
        start_url: './',
        scope: './',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'de',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true
      }
    })
  ]
});
