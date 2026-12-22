import { describe, expect, it } from 'vitest'
import { applyOverrides, filterAndSort, languagesByUse, neighbors } from './projects'

const base = { html_url: 'u', pushed_at: '2026-01-01T00:00:00Z', stargazers_count: 0 }
const raw = [
  { ...base, name: 'a', description: 'ok' },
  { ...base, name: 'fork', description: 'x', fork: true },
  { ...base, name: 'arq', description: 'x', archived: true },
  { ...base, name: 'sem', description: '  ' },
  { ...base, name: 'nulo', description: null as unknown as string },
  { ...base, name: 'estrela', description: 'y', stargazers_count: 5 },
  { ...base, name: 'recente', description: 'z', pushed_at: '2026-06-01T00:00:00Z' },
]
describe('filterAndSort', () => {
  it('remove forks, arquivados e sem descrição', () => {
    expect(filterAndSort(raw).map((r) => r.name)).toEqual(['estrela', 'recente', 'a'])
  })
  it('lista vazia', () => expect(filterAndSort([])).toEqual([]))
})
describe('applyOverrides', () => {
  const repos = filterAndSort(raw)
  it('oculta, ajusta e destaca', () => {
    const o = { somente: [], destaques: ['a'], ocultar: ['recente'], ajustes: { a: { titulo: 'A!' } } }
    const out = applyOverrides(repos, o)
    expect(out.map((p) => p.name)).toEqual(['a', 'estrela'])
    expect(out[0].titulo).toBe('A!')
  })
  it('semCodigo remove só o link do repositório daquele projeto', () => {
    const o = { somente: [], destaques: [], ocultar: [], ajustes: { a: { semCodigo: true } } }
    const out = applyOverrides(repos, o)
    expect(out.find((p) => p.name === 'a')?.html_url).toBe('')
    expect(out.find((p) => p.name === 'estrela')?.html_url).toBe('u')
  })
})

describe('somente e incluir', () => {
  it('filterAndSort mantém repositório sem descrição quando listado em incluir', () => {
    expect(filterAndSort(raw, ['sem']).map((r) => r.name)).toContain('sem')
    expect(filterAndSort(raw, ['sem']).find((r) => r.name === 'sem')?.description).toBe('')
    expect(filterAndSort(raw, ['fork']).map((r) => r.name)).not.toContain('fork')
  })
  it('applyOverrides com somente filtra e ordena em ordem alfabética', () => {
    const out = applyOverrides(filterAndSort(raw), { somente: ['recente', 'a'], destaques: [], ocultar: [], ajustes: {} })
    expect(out.map((p) => p.name)).toEqual(['a', 'recente'])
  })
  it('ordem alfabética pelo título, ignorando acento e maiúsculas', () => {
    const r = ['zeta', 'Água', 'beta', 'alfa'].map((name) => ({ ...base, name, description: 'd', homepage: null, language: null, topics: [] }))
    const out = applyOverrides(r, { somente: [], destaques: [], ocultar: [], ajustes: {} })
    expect(out.map((p) => p.titulo)).toEqual(['Água', 'alfa', 'beta', 'zeta'])
  })
  it('destaques vêm antes, depois o resto em ordem alfabética', () => {
    const r = ['c', 'a', 'b'].map((name) => ({ ...base, name, description: 'd', homepage: null, language: null, topics: [] }))
    const out = applyOverrides(r, { somente: [], destaques: ['c'], ocultar: [], ajustes: {} })
    expect(out.map((p) => p.name)).toEqual(['c', 'a', 'b'])
  })
  it('site do ajuste substitui o homepage do GitHub', () => {
    const r = [{ ...base, name: 'x', description: 'd', homepage: 'https://velho', language: null, topics: [] }]
    expect(applyOverrides(r, { somente: [], destaques: [], ocultar: [], ajustes: { x: { site: 'https://novo' } } })[0].homepage).toBe('https://novo')
  })
})
describe('languagesByUse', () => {
  it('ordena por uso e ignora nulos', () => {
    expect(languagesByUse([{ language: 'Dart' }, { language: 'Python' }, { language: null }, { language: 'Python' }])).toEqual(['Python', 'Dart'])
  })
})
describe('neighbors', () => {
  const l = [{ name: 'a' }, { name: 'b' }, { name: 'c' }]
  it('meio, início e fim', () => {
    expect(neighbors(l, 'b')).toEqual({ current: l[1], prev: l[0], next: l[2] })
    expect(neighbors(l, 'a').prev).toBeNull()
    expect(neighbors(l, 'c').next).toBeNull()
  })
  it('nome inexistente', () => expect(neighbors(l, 'x')).toEqual({ current: null, prev: null, next: null }))
})
