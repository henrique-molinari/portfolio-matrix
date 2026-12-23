/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { seoPlugin } from './vite-seo'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

/** theme-init.js não passa pelo empacotador: o endereço leva a versão do conteúdo para o cache não servir o antigo. */
const versionThemeInit = (): Plugin => ({
  name: 'version-theme-init',
  transformIndexHtml: (html) => html.replace('theme-init.js"', `theme-init.js?v=${createHash('md5').update(readFileSync('public/theme-init.js')).digest('hex').slice(0, 8)}"`),
})

// Base configurável para o GitHub Pages: VITE_BASE=/nome-do-repo/ npm run build
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), seoPlugin(), versionThemeInit()],
  server: { proxy: { '/api': 'http://localhost:8080' } }, // `node server/index.mjs` em outra aba para testar o admin no dev
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.mjs'] },
})
