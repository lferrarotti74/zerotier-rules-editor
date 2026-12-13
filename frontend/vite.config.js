import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { version } from './package.json'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // The optional .env file lives in the repository root
  const env = loadEnv(mode, '../', '')

  const defaultPolicy =
    env.VITE_DEFAULT_POLICY || readFileSync(new URL('./default-rules.txt', import.meta.url), 'utf8')

  return {
    define: {
      __DEFAULT_POLICY__: JSON.stringify(defaultPolicy),
      __APP_VERSION__: JSON.stringify(version),
    },
    plugins: [react()],
    server: {
      host: true,
      port: parseInt(env.VITE_PORT) || 3000,
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  }
})
