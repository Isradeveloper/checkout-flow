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

  const externalGatewayBaseUrl = env.VITE_EXTERNAL_GATEWAY_BASE_URL?.trim()
  if (externalGatewayBaseUrl) {
    proxy['/external-gateway-api'] = {
      target: externalGatewayBaseUrl,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/external-gateway-api/, ''),
    }
  } else {
    console.warn('[vite] VITE_EXTERNAL_GATEWAY_BASE_URL is not set; the /external-gateway-api proxy was not registered.')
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
