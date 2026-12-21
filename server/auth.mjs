// Autenticação do admin: senha com scrypt, sessão em cookie assinado (HMAC) e limite de tentativas.
import { scrypt as scryptCb, randomBytes, timingSafeEqual, createHmac } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCb)
const N = 16384, R = 8, P = 1, KEYLEN = 64

/** Gera `scrypt$N$r$p$salt$hash` (base64). Nunca guarde a senha em claro. */
export async function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = await scrypt(password, salt, KEYLEN, { N, r: R, p: P })
  return ['scrypt', N, R, P, salt.toString('base64'), hash.toString('base64')].join('$')
}

/** Compara a senha com o hash guardado, em tempo constante. Hash inválido nunca confere. */
export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    await scrypt(String(password), 'x', KEYLEN, { N, r: R, p: P }) // gasta o mesmo tempo
    return false
  }
  const [, n, r, p, salt, hash] = parts
  const expected = Buffer.from(hash, 'base64')
  const got = await scrypt(String(password), Buffer.from(salt, 'base64'), expected.length, { N: +n, r: +r, p: +p })
  return got.length === expected.length && timingSafeEqual(got, expected)
}

const b64 = (b) => Buffer.from(b).toString('base64url')
const sign = (secret, data) => createHmac('sha256', secret).update(data).digest('base64url')

export function makeSessionToken(secret, user, ttlMs, now = Date.now()) {
  const payload = b64(JSON.stringify({ u: user, exp: now + ttlMs }))
  return `${payload}.${sign(secret, payload)}`
}

/** Devolve o usuário da sessão ou null (assinatura errada, adulterada ou expirada). */
export function readSessionToken(secret, token, now = Date.now()) {
  const [payload, sig] = String(token || '').split('.')
  if (!payload || !sig) return null
  const good = sign(secret, payload)
  if (sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  try {
    const { u, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    return typeof u === 'string' && typeof exp === 'number' && exp > now ? u : null
  } catch { return null }
}

/** Janela deslizante: no máximo `max` eventos por chave a cada `windowMs`. */
export class RateLimiter {
  constructor(max, windowMs) { this.max = max; this.windowMs = windowMs; this.hits = new Map() }
  #recent(key, now) {
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs)
    if (list.length) this.hits.set(key, list); else this.hits.delete(key)
    return list
  }
  blocked(key, now = Date.now()) { return this.#recent(key, now).length >= this.max }
  hit(key, now = Date.now()) { const l = this.#recent(key, now); l.push(now); this.hits.set(key, l) }
  reset(key) { this.hits.delete(key) }
}

export function parseCookies(header) {
  const out = {}
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=')
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim()
  }
  return out
}
