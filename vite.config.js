import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = new URL(env.VITE_API_URL || 'http://localhost:8000/store-admin')
  const backendTarget = backendUrl.hostname === 'localhost'
    ? `${backendUrl.protocol}//127.0.0.1${backendUrl.port ? `:${backendUrl.port}` : ''}`
    : `${backendUrl.protocol}//${backendUrl.host}`

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    server: {
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
