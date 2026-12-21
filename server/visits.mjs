// Registro de acessos (somente leitura no painel admin). Guarda IP, aparelho e origem; nunca vai para o site público.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const DAY = 86400000, BRT = -3 * 3600000
const MAX_ROWS = 100000

export const isBot = (ua) => !ua || /bot|crawl|spider|slurp|curl|wget|python-requests|headless|lighthouse|monitor|uptime|preview|facebookexternalhit/i.test(ua)

export function parseUA(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Outro'
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Outro'
  return { browser, os, mobile: /Mobi|Android|iPhone|iPad/.test(ua) }
}

const visitorId = (ip, ua) => createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 12)

export class Visits {
  constructor(dir, retentionDays = 180) {
    mkdirSync(dir, { recursive: true })
    this.file = join(dir, 'visits.ndjson'); this.retention = retentionDays * DAY
    this.rows = []
    if (existsSync(this.file)) {
      for (const line of readFileSync(this.file, 'utf8').split('\n')) { if (line) try { this.rows.push(JSON.parse(line)) } catch { /* linha corrompida */ } }
    }
    this.purge()
  }
  add({ ip, ua, country, referrer, page }, now = Date.now()) {
    const row = { t: now, ip, ua: String(ua || '').slice(0, 300), c: country || '', r: String(referrer || '').slice(0, 200), p: String(page || '/').slice(0, 100), v: visitorId(ip, ua) }
    this.rows.push(row)
    try { appendFileSync(this.file, JSON.stringify(row) + '\n') } catch { /* disco indisponível: segue só em memória */ }
    if (this.rows.length > MAX_ROWS + 1000) { this.rows = this.rows.slice(-MAX_ROWS); this.#rewrite() }
    return row
  }
  /** Remove registros mais velhos que a retenção. */
  purge(now = Date.now()) {
    const keep = this.rows.filter((r) => now - r.t < this.retention)
    if (keep.length !== this.rows.length) { this.rows = keep; this.#rewrite() }
  }
  clear() { this.rows = []; this.#rewrite() }
  #rewrite() { try { writeFileSync(this.file, this.rows.map((r) => JSON.stringify(r)).join('\n') + (this.rows.length ? '\n' : '')) } catch { /* ignora */ } }

  stats(now = Date.now(), recent = 100) {
    const dayKey = (t) => new Date(t + BRT).toISOString().slice(0, 10)
    const today = dayKey(now)
    const within = (days) => this.rows.filter((r) => now - r.t < days * DAY)
    const sum = (rows) => ({ acessos: rows.length, unicos: new Set(rows.map((r) => r.v)).size })
    const byDay = []
    for (let i = 29; i >= 0; i--) {
      const key = dayKey(now - i * DAY)
      byDay.push({ dia: key, acessos: this.rows.filter((r) => dayKey(r.t) === key).length })
    }
    const pages = new Map()
    for (const r of this.rows) pages.set(r.p, (pages.get(r.p) ?? 0) + 1)
    return {
      total: sum(this.rows), hoje: sum(this.rows.filter((r) => dayKey(r.t) === today)), seteDias: sum(within(7)), trintaDias: sum(within(30)),
      porDia: byDay,
      paginas: [...pages.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([pagina, acessos]) => ({ pagina, acessos })),
      recentes: this.rows.slice(-recent).reverse().map((r) => ({ quando: new Date(r.t).toISOString(), ip: r.ip, pais: r.c, ...parseUA(r.ua), origem: r.r, pagina: r.p, visitante: r.v })),
    }
  }
}
