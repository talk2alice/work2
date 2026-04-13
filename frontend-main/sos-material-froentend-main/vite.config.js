import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const api = process.env.VITE_PROXY_TARGET || 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': { target: api, changeOrigin: true },
      '/users': { target: api, changeOrigin: true },
      '/user': { target: api, changeOrigin: true },
      '/api': { target: api, changeOrigin: true },
      '/health': { target: api, changeOrigin: true },
    },
  },
})
