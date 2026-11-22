import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/koguz/doorcast/',
  plugins: [react()],
  server: {
    proxy: {
      '/koguz/doorcast/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/koguz\/doorcast\/api/, ''),
      },
    },
  },
})
