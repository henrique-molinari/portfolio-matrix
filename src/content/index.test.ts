import { describe, expect, it } from 'vitest'
import { loadContent } from './index'

describe('loadContent', () => {
  it('tudo vazio/ausente gera listas vazias e sem skills derivadas', () => {
    const c = loadContent({})
    expect(c.projects).toEqual([])
    expect(c.experience).toEqual([])
    expect(c.achievements).toEqual([])
    expect(c.talks).toEqual([])
    expect(c.skills).toEqual([])
    expect(c.profile.sobre).toBe('')
  })
  it('snapshot nulo não quebra', () => expect(loadContent({ snapshot: null }).projects).toEqual([]))
  it('descarta itens incompletos', () => {
    const c = loadContent({ experience: [{ cargo: 'x' }, { cargo: 'a', empresa: 'b', inicio: '2020' }] })
    expect(c.experience).toHaveLength(1)
  })
  it('deriva habilidades das linguagens dos repositórios', () => {
    const r = (name: string, language: string) => ({ name, language, description: 'd', html_url: 'u', homepage: null, topics: [], stargazers_count: 0, pushed_at: '' })
    const c = loadContent({ snapshot: { repos: [r('a', 'Python'), r('b', 'Python'), r('c', 'Dart')] } })
    expect(c.skillsDerived).toBe(true)
    expect(c.skills[0].itens).toEqual(['Python', 'Dart'])
  })
  it('skills manuais têm prioridade', () => {
    const c = loadContent({ skills: [{ categoria: 'X', itens: ['y'] }] })
    expect(c.skillsDerived).toBe(false)
    expect(c.skills[0].itens).toEqual(['y'])
  })
  it('detalhes: ausentes viram vazio e itens em branco são descartados', () => {
    expect(loadContent({}).details).toEqual({})
    const c = loadContent({ details: { a: { resumo: ' x ', criei: ['ok', ''], conquistas: undefined } } })
    expect(c.details.a).toMatchObject({ resumo: 'x', criei: ['ok'], conquistas: [], tecnologias: [] })
  })
  it('imagem do detalhe vai para o projeto, e o override manual tem prioridade', () => {
    const r = { name: 'p', language: null, description: 'd', html_url: 'u', homepage: null, topics: [], stargazers_count: 0, pushed_at: '' }
    const d = { p: { imagem: 'projects/p.svg' } }
    expect(loadContent({ snapshot: { repos: [r] }, details: d }).projects[0].imagem).toBe('projects/p.svg')
    const o = { ajustes: { p: { imagem: 'meu.png' } } }
    expect(loadContent({ snapshot: { repos: [r] }, details: d, overrides: o }).projects[0].imagem).toBe('meu.png')
  })
})
