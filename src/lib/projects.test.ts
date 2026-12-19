import { describe, expect, it } from 'vitest'
import { applyOverrides, filterAndSort } from './projects'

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
    const o = { destaques: ['a'], ocultar: ['recente'], ajustes: { a: { titulo: 'A!' } } }
    const out = applyOverrides(repos, o)
    expect(out.map((p) => p.name)).toEqual(['a', 'estrela'])
    expect(out[0].titulo).toBe('A!')
  })
})
