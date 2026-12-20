/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: process.env.BASE ?? '/', // en GitHub Pages la app vive en /pruebas-fisicas/
  server: { host: true }, // accesible desde la tablet en la misma red
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'], maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 },
      manifest: {
        name: 'Pruebas físicas',
        short_name: 'Pruebas',
        description: 'Registro de marcas de las pruebas físicas por dorsal',
        lang: 'es',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#1f3b2d',
        background_color: '#f4f6f5',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
