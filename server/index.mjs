// Servidor do portfólio: serve o build estático e a API do admin (conteúdo editável + contador de acessos).
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { verifyPassword, makeSessionToken, readSessionToken, RateLimiter, parseCookies } from './auth.mjs'
import { DOC_KEYS, sanitizeDoc } from './schema.mjs'
import { Store } from './store.mjs'
import { Visits, isBot } from './visits.mjs'
import { StaticSite } from './static.mjs'

const SESSION_TTL = 8 * 3600 * 1000
const COOKIE = 'pm_session'

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function createApp({ dataDir, staticDir, adminUser, adminHash, secret, failDelayMs = 400 }) {
  mkdirSync(dataDir, { recursive: true })
  if (!secret) { // segredo de sessão persistente, gerado uma vez
    const f = join(dataDir, 'session.key')
    if (!existsSync(f)) writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 })
    secret = readFileSync(f, 'utf8').trim()
  }
  const store = new Store(dataDir), visits = new Visits(dataDir), site = new StaticSite(staticDir)
  const loginFails = new RateLimiter(5, 15 * 60000), hitLimit = new RateLimiter(60, 60000)
  const purgeTimer = setInterval(() => visits.purge(), 6 * 3600000); purgeTimer.unref()

  const clientIp = (req) => String(req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '')
  const isHttps = (req) => req.headers['x-forwarded-proto'] === 'https'
  const sessionUser = (req) => readSessionToken(secret, parseCookies(req.headers.cookie)[COOKIE])

  const json = (res, status, body, extra = {}) => {
    res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra })
    res.end(JSON.stringify(body))
  }
  const readBody = (req, limit) => new Promise((ok, fail) => {
    let size = 0; const chunks = []
    req.on('data', (c) => { size += c.length; if (size > limit) { fail(Object.assign(new Error('corpo grande demais'), { status: 413 })); req.destroy() } else chunks.push(c) })
    req.on('end', () => { try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}) } catch { fail(Object.assign(new Error('JSON inválido'), { status: 400 })) } })
    req.on('error', fail)
  })
  /** POST/PUT/DELETE: exige JSON e, se houver Origin, que seja o mesmo site (defesa extra contra CSRF). */
  const sameOrigin = (req) => {
    const o = req.headers.origin
    if (!o) return true
    try { return new URL(o).host === req.headers.host } catch { return false }
  }

  async function api(req, res, path) {
    const method = req.method
    if (path === '/api/health') return json(res, 200, { ok: true })
    if (method !== 'GET' && (!sameOrigin(req) || !String(req.headers['content-type'] || '').startsWith('application/json'))) return json(res, 403, { error: 'requisição recusada' })

    if (path === '/api/hit' && method === 'POST') {
      const ip = clientIp(req), ua = String(req.headers['user-agent'] || '')
      if (sessionUser(req) || isBot(ua) || hitLimit.blocked(ip)) return json(res, 204, {})
      hitLimit.hit(ip)
      const b = await readBody(req, 2048)
      const page = typeof b.page === 'string' && /^[\w#/.\-%]{0,100}$/.test(b.page) ? b.page : '/'
      let referrer = ''
      try { const r = new URL(String(b.referrer || '')); if (r.host !== req.headers.host) referrer = r.host } catch { /* sem origem */ }
      visits.add({ ip, ua, country: String(req.headers['cf-ipcountry'] || '').slice(0, 2), referrer, page })
      return json(res, 204, {})
    }

    if (path === '/api/admin/login' && method === 'POST') {
      if (!adminUser || !adminHash) return json(res, 503, { error: 'admin não configurado' })
      const ip = clientIp(req)
      if (loginFails.blocked(ip)) return json(res, 429, { error: 'muitas tentativas; aguarde alguns minutos' })
      const b = await readBody(req, 2048)
      const userOk = typeof b.user === 'string' && b.user === adminUser
      const passOk = await verifyPassword(typeof b.pass === 'string' ? b.pass.slice(0, 200) : '', adminHash) // sempre calcula, mesmo com usuário errado
      if (!(userOk && passOk)) { loginFails.hit(ip); await sleep(failDelayMs); return json(res, 401, { error: 'usuário ou senha inválidos' }) }
      loginFails.reset(ip)
      const cookie = `${COOKIE}=${makeSessionToken(secret, adminUser, SESSION_TTL)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL / 1000}${isHttps(req) ? '; Secure' : ''}`
      return json(res, 200, { ok: true, user: adminUser }, { 'Set-Cookie': cookie })
    }

    if (!path.startsWith('/api/admin/')) return json(res, 404, { error: 'não encontrado' })
    const user = sessionUser(req)
    if (!user) return json(res, 401, { error: 'não autenticado' })

    if (path === '/api/admin/me') return json(res, 200, { ok: true, user })
    if (path === '/api/admin/logout' && method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${isHttps(req) ? '; Secure' : ''}` })
    if (path === '/api/admin/content' && method === 'GET') return json(res, 200, { docs: store.get() })
    if (path === '/api/admin/content' && method === 'PUT') {
      const b = await readBody(req, 1024 * 1024)
      const patch = {}
      try {
        for (const [k, v] of Object.entries(b.docs && typeof b.docs === 'object' ? b.docs : {})) patch[k] = v === null ? null : sanitizeDoc(k, v)
      } catch (e) { return json(res, 400, { error: e.message }) }
      if (Object.keys(patch).length === 0) return json(res, 400, { error: `nada para salvar (válidos: ${DOC_KEYS.join(', ')})` })
      return json(res, 200, { ok: true, docs: store.update(patch) })
    }
    if (path === '/api/admin/stats' && method === 'GET') return json(res, 200, visits.stats(Object.fromEntries(new URL(req.url, 'http://x').searchParams)))
    if (path === '/api/admin/visits' && method === 'DELETE') { visits.clear(); return json(res, 200, { ok: true }) }
    return json(res, 404, { error: 'não encontrado' })
  }

  const server = createServer(async (req, res) => {
    const path = (req.url ?? '/').split('?')[0]
    try {
      if (path.startsWith('/api/')) return await api(req, res, path)
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, SECURITY_HEADERS); return res.end() }
      site.serve(req, res, store.get(), SECURITY_HEADERS)
    } catch (e) {
      if (!res.headersSent) json(res, e.status || 500, { error: e.status ? e.message : 'erro interno' })
      else res.end()
    }
  })
  server.on('close', () => clearInterval(purgeTimer))
  return { server, store, visits }
}

// Execução direta: node server/index.mjs
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server } = createApp({
    dataDir: resolve(process.env.DATA_DIR || './data'), staticDir: resolve(process.env.STATIC_DIR || './site'),
    adminUser: process.env.ADMIN_USER, adminHash: process.env.ADMIN_PASS_HASH,
  })
  const port = Number(process.env.PORT || 8080)
  server.listen(port, '0.0.0.0', () => console.log(`portfólio no ar na porta ${port}`))
}
