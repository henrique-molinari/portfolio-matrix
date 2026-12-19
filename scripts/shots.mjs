// Capturas 375/768/1280 (animado e reduced-motion) em shots/. Requer `npm run build`; usa vite preview.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

mkdirSync('shots', { recursive: true })
const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { shell: true, stdio: 'ignore' })
const url = 'http://localhost:4173/'
for (let i = 0; i < 50; i++) { try { if ((await fetch(url)).ok) break } catch { /* aguarda */ } await new Promise((r) => setTimeout(r, 200)) }

const browser = await chromium.launch()
const results = {}
try {
  for (const [w, h] of [[375, 800], [768, 1000], [1280, 800]]) {
    for (const [name, media] of [['anim', 'no-preference'], ['reduced', 'reduce']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: media })
      const page = await ctx.newPage()
      await page.goto(url)
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `shots/${name}-${w}.png` })
      await page.screenshot({ path: `shots/${name}-${w}-full.png`, fullPage: true })
      results[`${name}-${w}`] = { canvas: await page.locator('canvas.rain').count(), scrollW: await page.evaluate(() => document.documentElement.scrollWidth) }
      await ctx.close()
    }
  }
} finally { await browser.close(); srv.kill(); console.log(JSON.stringify(results)) }
