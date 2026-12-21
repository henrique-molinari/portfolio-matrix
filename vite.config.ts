/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { seoPlugin } from './vite-seo'

// Base configurável para o GitHub Pages: VITE_BASE=/nome-do-repo/ npm run build
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), seoPlugin()],
  server: { proxy: { '/api': 'http://localhost:8080' } }, // `node server/index.mjs` em outra aba para testar o admin no dev
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.mjs'] },
})
