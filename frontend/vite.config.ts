import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  server: {
    port: 5174,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'vue-toastification/dist/index.css': fileURLToPath(
        new URL('./node_modules/vue-toastification/dist/index.css', import.meta.url),
      ),
    },
  },
  optimizeDeps: {
    include: ['vue-toastification'],
  },
})
