import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], include: ['src/**/*.test.{ts,tsx}'], css: false },
  server: {
    port: 5173,
    // Same-origin in dev so the httpOnly refresh cookie works without CORS hassle.
    proxy: { '/api': 'http://localhost:8000', '/health': 'http://localhost:8000' },
  },
})
