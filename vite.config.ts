import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Windows cmd'de `set VITE_SAHTE_API=0 && npm run dev` değerin sonuna boşluk ekler ("0 ").
  // Bu yüzden değer kırpılır; yoksa site fark ettirmeden sahte modda kalırdı.
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const sahteApi = (env.VITE_SAHTE_API ?? '').trim() !== '0'

  return {
    base: '/koguz/doorcast/',
    plugins: [react()],
    define: {
      __SAHTE_API__: JSON.stringify(sahteApi),
    },
    server: {
      proxy: {
        '/koguz/doorcast/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/koguz\/doorcast\/api/, ''),
        },
      },
    },
  }
})
