import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')

  const proxy: Record<string, ProxyOptions> = {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  }

  const wompiBaseUrl = env.VITE_WOMPI_BASE_URL?.trim()
  if (wompiBaseUrl) {
    proxy['/wompi-api'] = {
      target: wompiBaseUrl,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/wompi-api/, ''),
    }
  } else {
    console.warn('[vite] VITE_WOMPI_BASE_URL no está definido; el proxy /wompi-api no se registró.')
  }

  return {
    plugins: [vue(), vueDevTools(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy,
    },
  }
})
