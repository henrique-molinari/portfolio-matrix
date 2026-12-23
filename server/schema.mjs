// Validação e limpeza do conteúdo enviado pelo admin: só chaves conhecidas, textos com limite, URLs http(s).
const TEXT = 6000, SHORT = 300

const str = (v, max = SHORT) => (typeof v === 'string' ? v.split('\0').join('').trim().slice(0, max) : '')
/** Só http(s) ou vazio: bloqueia javascript:, data: e afins. */
export function httpUrl(v) {
  const s = str(v, 500)
  if (!s) return ''
  try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '' } catch { return '' }
}
const email = (v) => { const s = str(v, 120); return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s) ? s : '' }
/** Caminho de imagem dentro do site (ex.: projects/x.png) ou URL http(s). */
const image = (v) => { const s = str(v, 200); return /^[\w][\w./-]*$/.test(s) && !s.includes('..') ? s : httpUrl(s) }
const list = (v, max, item) => (Array.isArray(v) ? v.slice(0, max).map(item).filter(Boolean) : [])
const strings = (v, max = 60, len = SHORT) => list(v, max, (x) => str(x, len))
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const slug = (v) => str(v, 100).replace(/[^\w.-]/g, '')
const keep = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => !(v === '' || (Array.isArray(v) && v.length === 0))))

const SCHEMAS = {
  profile: (v) => {
    const p = obj(v), l = obj(p.links)
    return {
      nome: str(p.nome, 120), headline: str(p.headline, 200), sobre: str(p.sobre, 12000), localizacao: str(p.localizacao, 120), foto: image(p.foto), fotoMatrix: image(p.fotoMatrix),
      links: { github: httpUrl(l.github), linkedin: httpUrl(l.linkedin), email: email(l.email), whatsapp: httpUrl(l.whatsapp), site: httpUrl(l.site) },
    }
  },
  experience: (v) => list(v, 50, (x) => { x = obj(x); const cargo = str(x.cargo), empresa = str(x.empresa); return cargo && empresa ? keep({ cargo, empresa, logo: image(x.logo), periodo: str(x.periodo), inicio: str(x.inicio, 40), fim: str(x.fim, 40), local: str(x.local), resumo: str(x.resumo, 400), descricao: str(x.descricao, TEXT) }) : null }),
  achievements: (v) => list(v, 50, (x) => { x = obj(x); const titulo = str(x.titulo); return titulo ? keep({ titulo, descricao: str(x.descricao, TEXT), data: str(x.data), link: httpUrl(x.link), tecnologias: strings(x.tecnologias, 20, 60) }) : null }),
  talks: (v) => list(v, 50, (x) => { x = obj(x); const titulo = str(x.titulo); return titulo ? keep({ titulo, evento: str(x.evento), data: str(x.data), link: httpUrl(x.link), descricao: str(x.descricao, TEXT) }) : null }),
  skills: (v) => list(v, 30, (x) => { x = obj(x); const itens = strings(x.itens, 80, 60); return itens.length ? { categoria: str(x.categoria, 80), itens } : null }),
  topics: (v) => list(v, 20, (x) => { x = obj(x); const titulo = str(x.titulo, 80); return titulo ? keep({ titulo, texto: str(x.texto, 12000), itens: strings(x.itens, 40, 500) }) : null }),
  details: (v) => {
    const out = {}
    for (const [name, d0] of Object.entries(obj(v)).slice(0, 100)) {
      const d = obj(d0), key = slug(name)
      if (!key) continue
      out[key] = keep({ resumo: str(d.resumo, TEXT), status: str(d.status, 500), nota: str(d.nota, 500), imagem: image(d.imagem), criei: strings(d.criei, 40, 600), conquistas: strings(d.conquistas, 40, 600), tecnologias: strings(d.tecnologias, 40, 60) })
    }
    return out
  },
  overrides: (v) => {
    const o = obj(v), ajustes = {}
    for (const [name, a0] of Object.entries(obj(o.ajustes)).slice(0, 100)) {
      const a = obj(a0), key = slug(name)
      if (key) ajustes[key] = keep({ titulo: str(a.titulo, 120), descricao: str(a.descricao, 600), imagem: image(a.imagem), site: httpUrl(a.site) })
    }
    const names = (x) => strings(x, 100, 100).map(slug).filter(Boolean)
    return { somente: names(o.somente), destaques: names(o.destaques), ocultar: names(o.ocultar), ajustes }
  },
  extraRepos: (v) => list(v, 50, (x) => {
    x = obj(x); const name = slug(x.name)
    return name ? { name, description: str(x.description, 600), html_url: httpUrl(x.html_url), homepage: httpUrl(x.homepage) || null, language: str(x.language, 40) || null, topics: strings(x.topics, 10, 40), stargazers_count: 0, pushed_at: str(x.pushed_at, 40) } : null
  }),
}

export const DOC_KEYS = Object.keys(SCHEMAS)

/** Limpa um documento; chave desconhecida é erro. */
export function sanitizeDoc(key, value) {
  if (!Object.hasOwn(SCHEMAS, key)) throw new Error(`documento desconhecido: ${key}`)
  return SCHEMAS[key](value)
}
