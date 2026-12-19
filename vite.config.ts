/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { seoPlugin } from './vite-seo'

// Base configurável para o GitHub Pages: VITE_BASE=/nome-do-repo/ npm run build
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), seoPlugin()],
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
