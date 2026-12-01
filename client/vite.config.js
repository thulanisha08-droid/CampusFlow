
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'wondering-similarly-tradition-phoenix.trycloudflare.com'
    ],
    proxy: {
      '/api': {
        target: 'http://backend:5000',
        changeOrigin: true
      },
      '/ws': {
        target: 'ws://backend:5000',
        ws: true,
        changeOrigin: true
      }
    }
  }
})
