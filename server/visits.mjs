// Registro de acessos (somente leitura no painel admin). Guarda IP, aparelho e origem; nunca vai para o site público.
// Depois de 180 dias o registro perde IP e identificação e fica só para a contagem (até 3 anos).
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

const ymd = /^\d{4}-\d{2}-\d{2}$/
const dayKey = (t) => new Date(t + BRT).toISOString().slice(0, 10)
const dayStart = (key) => Date.parse(`${key}T00:00:00Z`) - BRT // meia-noite em Brasília

/** Aparelho do registro: os antigos já vêm resumidos (sem o user agent). */
const device = (r) => r.d ?? parseUA(r.ua)
/** Campos que dá para filtrar e agrupar. */
const FIELDS = {
  ip: (r) => r.ip, pais: (r) => r.c || '—', pagina: (r) => r.p, origem: (r) => r.r || 'direto',
  navegador: (r) => device(r).browser, sistema: (r) => device(r).os, aparelho: (r) => (device(r).mobile ? 'celular' : 'computador'),
}
export const FILTERS = Object.keys(FIELDS)

const summary = (rows) => ({
  acessos: rows.length,
  unicos: new Set(rows.filter((r) => r.v).map((r) => r.v)).size,
  ips: new Set(rows.filter((r) => r.ip).map((r) => r.ip)).size,
})

/** Conta por valor, do maior para o menor. */
function rank(rows, get, limit) {
  const m = new Map()
  for (const r of rows) { const k = get(r); if (k) m.set(k, (m.get(k) ?? 0) + 1) }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, limit).map(([nome, acessos]) => ({ nome, acessos }))
}

/** Série contínua do período: por hora (um dia), por dia (até ~3 meses) ou por mês. */
function series(rows, from, to) {
  const days = Math.round((dayStart(to) - dayStart(from)) / DAY) + 1
  const bucket = days <= 1 ? 'hora' : days <= 92 ? 'dia' : 'mes'
  const keyOf = bucket === 'hora' ? (t) => new Date(t + BRT).toISOString().slice(11, 13)
    : bucket === 'dia' ? dayKey : (t) => dayKey(t).slice(0, 7)
  const keys = bucket === 'hora' ? Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))
    : [...new Set(Array.from({ length: days }, (_, i) => keyOf(dayStart(from) + i * DAY)))]
  const groups = new Map(keys.map((k) => [k, []]))
  for (const r of rows) groups.get(keyOf(r.t))?.push(r)
  return { bucket, serie: keys.map((chave) => { const s = summary(groups.get(chave)); return { chave, acessos: s.acessos, unicos: s.unicos } }) }
}

export class Visits {
  constructor(dir, retentionDays = 180, historyDays = 3 * 365) {
    mkdirSync(dir, { recursive: true })
    this.file = join(dir, 'visits.ndjson'); this.retention = retentionDays * DAY; this.history = historyDays * DAY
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
  /** Tira IP e identificação dos registros velhos e apaga os que passaram do histórico. */
  purge(now = Date.now()) {
    let changed = false
    const keep = []
    for (const r of this.rows) {
      const age = now - r.t
      if (age >= this.history) { changed = true; continue }
      if (age >= this.retention && !r.d) { changed = true; keep.push({ t: r.t, c: r.c, r: r.r, p: r.p, d: parseUA(r.ua) }) } else keep.push(r)
    }
    if (changed) { this.rows = keep; this.#rewrite() }
  }
  clear() { this.rows = []; this.#rewrite() }
  #rewrite() { try { writeFileSync(this.file, this.rows.map((r) => JSON.stringify(r)).join('\n') + (this.rows.length ? '\n' : '')) } catch { /* ignora */ } }

  /** Números de um período (`de`/`ate`: AAAA-MM-DD em Brasília; sem eles, tudo), com filtros opcionais. */
  stats(query = {}, now = Date.now(), recent = 100) {
    const today = dayKey(now)
    const first = this.rows.length ? dayKey(this.rows.reduce((m, r) => Math.min(m, r.t), now)) : today
    const valid = (v) => typeof v === 'string' && ymd.test(v) && !Number.isNaN(dayStart(v))
    let from = valid(query.de) ? query.de : first, to = valid(query.ate) ? query.ate : today
    if (from > to) [from, to] = [to, from]
    if (dayStart(to) - dayStart(from) > this.history) from = dayKey(dayStart(to) - this.history) // limita o tamanho da série
    const active = FILTERS.filter((f) => typeof query[f] === 'string' && query[f] !== '')
    const rows = this.rows.filter((r) => active.every((f) => FIELDS[f](r) === query[f]))
    const between = (a, b) => rows.filter((r) => r.t >= a && r.t < b)
    const start = dayStart(from), end = dayStart(to) + DAY
    const inside = between(start, end).sort((a, b) => a.t - b.t)
    const hours = Array.from({ length: 24 }, () => 0)
    for (const r of inside) hours[new Date(r.t + BRT).getUTCHours()]++
    const byIp = new Map()
    for (const r of inside) {
      if (!r.ip) continue
      const e = byIp.get(r.ip) ?? { ip: r.ip, acessos: 0, pais: '', aparelho: '', ultimo: 0 }
      const d = device(r)
      e.acessos++; e.pais = r.c; e.aparelho = `${d.browser} · ${d.os}`; e.ultimo = r.t
      byIp.set(r.ip, e)
    }
    return {
      periodo: { de: from, ate: to }, primeiro: first, ...series(inside, from, to),
      total: summary(inside), anterior: summary(between(start - (end - start), start)), horas: hours,
      grupos: Object.fromEntries(FILTERS.filter((f) => f !== 'ip').map((f) => [f, rank(inside, FIELDS[f], 8)])),
      ips: [...byIp.values()].sort((a, b) => b.acessos - a.acessos || b.ultimo - a.ultimo).slice(0, 50).map((e) => ({ ...e, ultimo: new Date(e.ultimo).toISOString() })),
      recentes: inside.slice(-recent).reverse().map((r) => ({ quando: new Date(r.t).toISOString(), ip: r.ip || '', pais: r.c, ...device(r), origem: r.r, pagina: r.p })),
    }
  }
}
