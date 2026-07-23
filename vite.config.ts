import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// 纯前端工程：H5 构建产物由 Capacitor 封装为安卓/iOS APP
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  build: {
    target: 'es2019',
    chunkSizeWarningLimit: 1500,
    // 拆分 vendor，避免单包过大
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          parser: ['cheerio', 'axios'],
          icons: ['@tabler/icons-react'],
        },
      },
    },
  },
})
