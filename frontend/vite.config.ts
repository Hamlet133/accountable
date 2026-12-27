import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const host = '127.0.0.1'

export default defineConfig({
  plugins: [react()],
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE,
  server: {
    host,
    port: Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173),
    strictPort: true,
    // Host and Origin stay as the browser sent them, so the backend's own check still means something.
    proxy: { '/api': { target: `http://${host}:${process.env.ACCOUNTABLE_PORT ?? 8000}`, changeOrigin: false } },
  },
  build: { chunkSizeWarningLimit: 1500 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
  },
})
