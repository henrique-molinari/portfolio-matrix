// Verifica o fluxo cartão -> página do projeto -> voltar, e captura as páginas. Requer build.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { shell: true, stdio: 'ignore' })
const url = 'http://localhost:4173/'
for (let i = 0; i < 50; i++) { try { if ((await fetch(url)).ok) break } catch { /* aguarda */ } await new Promise((r) => setTimeout(r, 200)) }
const b = await chromium.launch()
const out = {}
try {
  for (const [w, h] of [[1280, 800], [375, 800]]) {
    const page = await (await b.newContext({ viewport: { width: w, height: h } })).newPage()
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
    await page.goto(url); await page.waitForTimeout(500)
    await page.getByRole('link', { name: 'WaitOrBuy', exact: true }).first().click()
    await page.waitForTimeout(1200)
    out[`${w}-hash`] = await page.evaluate(() => location.hash)
    out[`${w}-h1`] = await page.locator('h1').innerText()
    out[`${w}-title`] = await page.title()
    await page.screenshot({ path: `shots/projeto-waitorbuy-${w}.png`, fullPage: true })
    await page.getByRole('link', { name: /voltar aos projetos/ }).click(); await page.waitForTimeout(1200)
    out[`${w}-voltou`] = (await page.locator('#projetos').boundingBox())?.y < h
    for (const n of ['universo-kart', 'psyascii-studio']) { await page.goto(`${url}#/projeto/${n}`); await page.waitForTimeout(900); await page.screenshot({ path: `shots/projeto-${n}-${w}.png`, fullPage: true }) }
    await page.goBack(); await page.waitForTimeout(900)
    out[`${w}-errs`] = errs
    await page.close()
  }
} finally { await b.close(); srv.kill(); console.log(JSON.stringify(out, null, 1)) }
