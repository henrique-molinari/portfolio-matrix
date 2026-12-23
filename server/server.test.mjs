// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hashPassword, verifyPassword, makeSessionToken, readSessionToken, RateLimiter } from './auth.mjs'
import { sanitizeDoc, httpUrl } from './schema.mjs'
import { parseUA, isBot, Visits } from './visits.mjs'
import { resolveSafe } from './static.mjs'
import { createApp } from './index.mjs'

describe('senha e sessão', () => {
  it('confere a senha certa e recusa a errada ou hash inválido', async () => {
    const h = await hashPassword('segredo-de-teste')
    expect(h.startsWith('scrypt$')).toBe(true)
    expect(await verifyPassword('segredo-de-teste', h)).toBe(true)
    expect(await verifyPassword('outra', h)).toBe(false)
    expect(await verifyPassword('x', 'lixo')).toBe(false)
    expect(await verifyPassword('x', '')).toBe(false)
  })
  it('token assinado: vale, expira e rejeita adulteração', () => {
    const t = makeSessionToken('s', 'root', 1000, 0)
    expect(readSessionToken('s', t, 500)).toBe('root')
    expect(readSessionToken('s', t, 2000)).toBeNull()
    expect(readSessionToken('outro', t, 500)).toBeNull()
    expect(readSessionToken('s', t.replace(/^./, 'A'), 500)).toBeNull()
    expect(readSessionToken('s', '', 0)).toBeNull()
  })
  it('limitador bloqueia depois do máximo e libera com o tempo', () => {
    const l = new RateLimiter(2, 1000)
    l.hit('a', 0); l.hit('a', 10)
    expect(l.blocked('a', 20)).toBe(true)
    expect(l.blocked('b', 20)).toBe(false)
    expect(l.blocked('a', 2000)).toBe(false)
  })
})

describe('schema', () => {
  it('só aceita links http(s)', () => {
    expect(httpUrl('javascript:alert(1)')).toBe('')
    expect(httpUrl('data:text/html,x')).toBe('')
    expect(httpUrl('https://exemplo.com/a')).toBe('https://exemplo.com/a')
  })
  it('perfil: limpa, corta e descarta link perigoso', () => {
    const p = sanitizeDoc('profile', { nome: '  Ana  ', sobre: 'x'.repeat(20000), links: { github: 'javascript:1', email: 'nao-e-email', site: 'https://a.com' }, extra: 'x' })
    expect(p.nome).toBe('Ana'); expect(p.sobre).toHaveLength(12000)
    expect(p.links).toEqual({ github: '', linkedin: '', email: '', whatsapp: '', site: 'https://a.com/' })
    expect(p.extra).toBeUndefined()
  })
  it('listas descartam itens incompletos e vazios', () => {
    expect(sanitizeDoc('experience', [{ cargo: 'a' }, { cargo: 'a', empresa: 'b', descricao: '' }])).toEqual([{ cargo: 'a', empresa: 'b' }])
    expect(sanitizeDoc('skills', [{ categoria: '', itens: ['A', '', 'B'] }, { categoria: 'x', itens: [] }])).toEqual([{ categoria: '', itens: ['A', 'B'] }])
    expect(sanitizeDoc('topics', [{ titulo: '', texto: 'x' }])).toEqual([])
  })
  it('imagem não aceita caminho para fora do site', () => {
    expect(sanitizeDoc('details', { p: { imagem: '../../etc/passwd' } }).p.imagem).toBeUndefined()
    expect(sanitizeDoc('details', { p: { imagem: 'projects/p.png' } }).p.imagem).toBe('projects/p.png')
  })
  it('documento desconhecido é erro', () => expect(() => sanitizeDoc('senha', {})).toThrow())
})

describe('acessos', () => {
  it('reconhece navegador, sistema e robôs', () => {
    expect(parseUA('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537')).toMatchObject({ browser: 'Chrome', os: 'Windows', mobile: false })
    expect(parseUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17) Safari/605 Mobile')).toMatchObject({ os: 'iOS', mobile: true })
    expect(isBot('Googlebot/2.1')).toBe(true); expect(isBot('')).toBe(true); expect(isBot('Mozilla/5.0 Chrome/120')).toBe(false)
  })
  const day = 86400000, now = Date.UTC(2026, 11, 20, 15) // 12h em Brasília
  const sample = () => {
    const v = new Visits(mkdtempSync(join(tmpdir(), 'v-')))
    v.add({ ip: '2.2.2.2', ua: 'Mozilla (iPhone) Safari/605 Mobile', page: '/', country: 'US' }, now - 3 * day)
    v.add({ ip: '1.1.1.1', ua: 'a', page: '#/projeto/x', country: 'BR' }, now - 1000)
    v.add({ ip: '1.1.1.1', ua: 'a', page: '/', country: 'BR', referrer: 'google.com' }, now)
    return v
  }
  it('um dia: conta por hora e compara com o dia anterior', () => {
    const s = sample().stats({ de: '2026-12-20', ate: '2026-12-20' }, now)
    expect(s.total).toEqual({ acessos: 2, unicos: 1, ips: 1 })
    expect(s.anterior.acessos).toBe(0)
    expect(s.bucket).toBe('hora')
    expect(s.serie).toHaveLength(24)
    expect(s.serie[11].acessos + s.serie[12].acessos).toBe(2)
    expect(s.ips).toMatchObject([{ ip: '1.1.1.1', acessos: 2, pais: 'BR' }])
  })
  it('semana por dia, ano por mês e tudo desde o primeiro registro', () => {
    const v = sample()
    const week = v.stats({ de: '2026-12-14', ate: '2026-12-20' }, now)
    expect([week.bucket, week.serie.length, week.total.acessos, week.total.unicos]).toEqual(['dia', 7, 3, 2])
    const year = v.stats({ de: '2026-01-01', ate: '2026-12-31' }, now)
    expect([year.bucket, year.serie.length, year.serie[11].acessos]).toEqual(['mes', 12, 3])
    expect(v.stats({}, now).periodo).toEqual({ de: '2026-12-17', ate: '2026-12-20' })
    expect(v.stats({ de: 'x', ate: '<y>' }, now).total.acessos).toBe(3)
  })
  it('filtra por IP, país, aparelho e origem', () => {
    const v = sample()
    expect(v.stats({ ip: '2.2.2.2' }, now).total.acessos).toBe(1)
    expect(v.stats({ pais: 'BR', origem: 'google.com' }, now).total.acessos).toBe(1)
    expect(v.stats({ aparelho: 'celular' }, now).grupos.pais).toEqual([{ nome: 'US', acessos: 1 }])
  })
  it('depois da retenção tira o IP mas mantém a contagem; depois do histórico, apaga', () => {
    const v = new Visits(mkdtempSync(join(tmpdir(), 'v-')), 10, 100)
    v.add({ ip: '1.1.1.1', ua: 'Mozilla (Windows NT) Chrome/120', country: 'BR' }, 0)
    v.purge(30 * day)
    expect(JSON.stringify(v.rows)).not.toContain('1.1.1.1')
    expect(v.rows[0]).toEqual({ t: 0, c: 'BR', r: '', p: '/', d: { browser: 'Chrome', os: 'Windows', mobile: false } })
    expect(v.stats({}, 30 * day).total).toEqual({ acessos: 1, unicos: 0, ips: 0 })
    v.purge(200 * day)
    expect(v.rows).toHaveLength(0)
  })
})

describe('caminhos estáticos', () => {
  it('bloqueia path traversal', () => {
    expect(resolveSafe('/srv/site', '/../etc/passwd')).toBeNull()
    expect(resolveSafe('/srv/site', '/%2e%2e/etc/passwd')).toBeNull()
    expect(resolveSafe('/srv/site', '/assets/a.js')).toContain('assets')
  })
})

describe('API', () => {
  let base, srv, cookie = ''
  const call = (path, { method = 'GET', body, headers = {} } = {}) =>
    fetch(base + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined })
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'api-')), site = join(dir, 'site')
    mkdirSync(join(site, 'assets'), { recursive: true })
    writeFileSync(join(site, 'index.html'), '<!doctype html><html><head><title>t</title></head><body>oi</body></html>')
    writeFileSync(join(site, 'assets', 'a.js'), 'console.log(1)')
    const { server } = createApp({ dataDir: join(dir, 'data'), staticDir: site, adminUser: 'root', adminHash: await hashPassword('senha-de-teste'), failDelayMs: 0 })
    await new Promise((r) => server.listen(0, '127.0.0.1', r))
    srv = server; base = `http://127.0.0.1:${server.address().port}`
  })
  afterAll(() => new Promise((r) => srv.close(r)))

  it('rotas do admin exigem login', async () => {
    for (const p of ['/api/admin/me', '/api/admin/content', '/api/admin/stats']) expect((await call(p)).status).toBe(401)
    expect((await call('/api/admin/content', { method: 'PUT', body: { docs: { profile: {} } } })).status).toBe(401)
  })
  it('login errado falha e o certo devolve cookie HttpOnly', async () => {
    expect((await call('/api/admin/login', { method: 'POST', body: { user: 'root', pass: 'errada' } })).status).toBe(401)
    expect((await call('/api/admin/login', { method: 'POST', body: { user: 'outro', pass: 'senha-de-teste' } })).status).toBe(401)
    const r = await call('/api/admin/login', { method: 'POST', body: { user: 'root', pass: 'senha-de-teste' } })
    expect(r.status).toBe(200)
    const sc = r.headers.get('set-cookie')
    expect(sc).toMatch(/HttpOnly/); expect(sc).toMatch(/SameSite=Strict/)
    cookie = sc.split(';')[0]
    expect((await call('/api/admin/me')).status).toBe(200)
  })
  it('salva conteúdo limpo e o embute no HTML da página inicial', async () => {
    const r = await call('/api/admin/content', { method: 'PUT', body: { docs: { profile: { nome: 'Teste', links: { github: 'javascript:x' } }, talks: [{ titulo: '</script><b>x' }] } } })
    expect(r.status).toBe(200)
    cookie = ''
    const html = await (await call('/')).text()
    expect(html).toContain('id="portfolio-content"')
    expect(html).not.toContain('</script><b>')
    expect(html).toContain('\\u003c/script>')
    expect(html).not.toContain('javascript:x')
  })
  it('recusa documento desconhecido, origem estranha e corpo que não é JSON', async () => {
    const l = await call('/api/admin/login', { method: 'POST', body: { user: 'root', pass: 'senha-de-teste' } })
    cookie = l.headers.get('set-cookie').split(';')[0]
    expect((await call('/api/admin/content', { method: 'PUT', body: { docs: { senha: 'x' } } })).status).toBe(400)
    expect((await call('/api/admin/content', { method: 'PUT', body: { docs: { skills: [] } }, headers: { Origin: 'https://malvado.com' } })).status).toBe(403)
    const r = await fetch(base + '/api/admin/content', { method: 'PUT', headers: { cookie, 'Content-Type': 'text/plain' }, body: '{}' })
    expect(r.status).toBe(403)
  })
  it('contador: registra acesso de visitante, ignora robô e dono logado', async () => {
    const ua = 'Mozilla/5.0 (Windows NT 10.0) Chrome/120'
    const hit = (headers) => fetch(base + '/api/hit', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ page: '#/projeto/x', referrer: 'https://google.com/q' }) })
    await hit({ 'user-agent': ua, 'cf-connecting-ip': '9.9.9.9', 'cf-ipcountry': 'BR' })
    await hit({ 'user-agent': 'Googlebot/2.1', 'cf-connecting-ip': '8.8.8.8' })
    await hit({ 'user-agent': ua, cookie })
    const s = await (await call('/api/admin/stats')).json()
    expect(s.total.acessos).toBe(1)
    expect(s.recentes[0]).toMatchObject({ ip: '9.9.9.9', pais: 'BR', browser: 'Chrome', origem: 'google.com', pagina: '#/projeto/x' })
  })
  it('limita tentativas de login por IP', async () => {
    cookie = ''
    let last = 0
    for (let i = 0; i < 7; i++) last = (await call('/api/admin/login', { method: 'POST', body: { user: 'root', pass: 'x' }, headers: { 'cf-connecting-ip': '7.7.7.7' } })).status
    expect(last).toBe(429)
  })
  it('serve assets e não vaza arquivos fora do build', async () => {
    expect((await call('/assets/a.js')).status).toBe(200)
    expect((await call('/assets/nao-existe.js')).status).toBe(404)
    expect([400, 404]).toContain((await call('/..%2f..%2fserver%2findex.mjs')).status)
    expect((await call('/')).headers.get('content-security-policy')).toContain("default-src 'self'")
  })
})
