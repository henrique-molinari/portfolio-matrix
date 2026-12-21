// Guarda o conteúdo editado (um arquivo JSON) com escrita atômica e histórico das últimas versões.
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

export class Store {
  constructor(dir, keepHistory = 30) {
    this.file = join(dir, 'content.json'); this.hist = join(dir, 'history'); this.keep = keepHistory
    mkdirSync(this.hist, { recursive: true })
    this.docs = {}
    try { if (existsSync(this.file)) this.docs = JSON.parse(readFileSync(this.file, 'utf8')) } catch { this.docs = {} }
    this.version = 1
  }
  get() { return this.docs }
  /** Aplica `patch` (chave → documento limpo; null remove a chave) e grava. */
  update(patch) {
    if (existsSync(this.file)) writeFileSync(join(this.hist, `content-${Date.now()}.json`), readFileSync(this.file))
    const next = { ...this.docs }
    for (const [k, v] of Object.entries(patch)) { if (v === null) delete next[k]; else next[k] = v }
    const tmp = `${this.file}.tmp`
    writeFileSync(tmp, JSON.stringify(next))
    renameSync(tmp, this.file)
    this.docs = next; this.version++
    const old = readdirSync(this.hist).filter((f) => f.startsWith('content-')).sort()
    for (const f of old.slice(0, Math.max(0, old.length - this.keep))) unlinkSync(join(this.hist, f))
    return next
  }
}
