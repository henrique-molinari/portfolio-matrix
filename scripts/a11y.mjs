// Auditoria axe (contraste AA, rótulos) nos modos vermelho e azul. Requer build.
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { spawn } from 'node:child_process'
const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { shell: true, stdio: 'ignore' })
const url = 'http://localhost:4173/'
for (let i = 0; i < 50; i++) { try { if ((await fetch(url)).ok) break } catch { /* aguarda */ } await new Promise((r) => setTimeout(r, 200)) }
const b = await chromium.launch()
try {
  for (const route of ['', '#/projeto/extrato.io', '#/projeto/psyascii-studio']) {
    const page = await (await b.newContext({ reducedMotion: 'reduce' })).newPage()
    
    await page.goto(url + route); await page.waitForTimeout(800)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    console.log(route || 'início', 'violações:', r.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', ') || 'nenhuma')
  }
} finally { await b.close(); srv.kill() }
