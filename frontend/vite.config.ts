import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8010',
        changeOrigin: true,
      },
      '/feed': {
        target: 'http://127.0.0.1:8010',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://127.0.0.1:8010',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://127.0.0.1:8010',
        changeOrigin: true,
      },
    },
  },
})
