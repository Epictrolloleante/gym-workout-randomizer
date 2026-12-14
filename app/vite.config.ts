import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// base relativa: funciona igual en GitHub Pages (/gym-app/) que en local.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icono.svg'],
      workbox: {
        // Modelos 3D realistas: no van en la descarga inicial; se guardan al verlos la primera vez.
        runtimeCaching: [{
          urlPattern: /\/modelos\/.*\.glb$/,
          handler: 'CacheFirst',
          options: { cacheName: 'modelos-3d', expiration: { maxEntries: 400 } },
        }],
      },
      manifest: {
        name: 'Gym Random',
        short_name: 'Gym',
        description: 'Rutinas aleatorias balanceadas para entrenar en pareja',
        lang: 'es-MX',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
