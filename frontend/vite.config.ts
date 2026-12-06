import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const proxy = { '/api': process.env.LUNAR_API_PROXY_TARGET ?? 'http://127.0.0.1:8080' }

export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  server: { proxy },
  preview: { proxy },
  build: {
    rollupOptions: {
      output: { manualChunks: { 'react-vendor': ['react', 'react-dom', 'react-router-dom'], 'motion-vendor': ['motion/react'] } },
    },
  },
})
