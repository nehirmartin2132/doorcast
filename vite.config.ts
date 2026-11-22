import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Sunucuda adres: homes.ieu.edu.tr/koguz/doorcast
export default defineConfig({
  base: '/koguz/doorcast/',
  plugins: [react()],
  server: {
    proxy: {
      // Lokal geliştirme: `php -S localhost:8000 -t php` ile çalışan PHP'ye yönlendir
      '/koguz/doorcast/api': {
        target: 'http://localhost:8000',
        rewrite: (path) => path.replace('/koguz/doorcast', ''),
      },
    },
  },
})
