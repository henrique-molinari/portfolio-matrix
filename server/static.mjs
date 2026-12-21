// Arquivos estáticos do build (dist), com proteção contra path traversal e cache adequado.
import { createReadStream, statSync, readFileSync } from 'node:fs'
import { extname, join, normalize, sep } from 'node:path'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
}

/** Caminho seguro dentro de `root` ou null. */
export function resolveSafe(root, urlPath) {
  let p
  try { p = decodeURIComponent(urlPath.split('?')[0]) } catch { return null }
  if (p.includes('\0')) return null
  const base = normalize(root), full = normalize(join(base, p))
  return full === base || full.startsWith(base + sep) ? full : null
}

export class StaticSite {
  constructor(root) {
    this.root = normalize(root)
    try { this.indexHtml = readFileSync(join(this.root, 'index.html'), 'utf8') } catch { this.indexHtml = '<!doctype html><title>build ausente</title>' }
  }
  /** HTML da página inicial, com o conteúdo editado (JSON em script não executável) embutido. */
  renderIndex(docs) {
    if (!docs || Object.keys(docs).length === 0) return this.indexHtml
    const json = JSON.stringify(docs).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
    return this.indexHtml.replace('</head>', `<script id="portfolio-content" type="application/json">${json}</script></head>`)
  }
  serve(req, res, docs, headers) {
    const urlPath = req.url ?? '/'
    const full = resolveSafe(this.root, urlPath)
    if (!full) { res.writeHead(400, headers); return res.end('Bad request') }
    let file = full, st
    try { st = statSync(file); if (st.isDirectory()) { file = join(file, 'index.html'); st = statSync(file) } } catch { st = null }
    const isIndex = !st || file.endsWith(`${sep}index.html`)
    if (isIndex) {
      if (!st && /\.[a-z0-9]{2,5}$/i.test(urlPath.split('?')[0])) { res.writeHead(404, headers); return res.end('Not found') }
      const body = this.renderIndex(docs)
      res.writeHead(200, { ...headers, 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache' })
      return req.method === 'HEAD' ? res.end() : res.end(body)
    }
    const immutable = urlPath.startsWith('/assets/')
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' })
    if (req.method === 'HEAD') return res.end()
    createReadStream(file).pipe(res)
  }
}
