import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: '/espanol-1200/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const level = id.match(/src\/content\/(A1|A2|B1|B2|C1|C2)\//)?.[1]
          if (level) return 'course-' + level.toLowerCase()
          if (id.includes('/node_modules/zod/')) return 'validation'
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/espanol-1200/',
        lang: 'uk',
        name: 'Español 1200',
        short_name: 'Español 1200',
        description: 'Іспанська мова українською',
        start_url: '/espanol-1200/',
        scope: '/espanol-1200/',
        display: 'standalone',
        background_color: '#f6f7f2',
        theme_color: '#113c39',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{html,js,css,png,woff2,svg}'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        navigateFallback: '/espanol-1200/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
