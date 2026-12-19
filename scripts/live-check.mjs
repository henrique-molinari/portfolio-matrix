import { chromium, devices } from 'playwright'
const url = process.argv[2]
const b = await chromium.launch()
const page = await (await b.newContext({ ...devices['Pixel 7'] })).newPage()
page.on('console', (m) => console.log('console', m.type(), m.text()))
page.on('pageerror', (e) => console.log('pageerror', e.message))
page.on('response', (r) => console.log(r.status(), r.headers()['content-type'], r.url()))
page.on('requestfailed', (r) => console.log('FAILED', r.url(), r.failure()?.errorText))
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)
console.log('body bg', await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'root children', await page.evaluate(() => document.getElementById('root').children.length))
await page.screenshot({ path: 'shots/live-mobile.png' })
await b.close()
