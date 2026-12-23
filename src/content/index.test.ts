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
  it('links com esquema perigoso são descartados', () => {
    const c = loadContent({ profile: { links: { github: 'javascript:alert(1)', linkedin: 'https://l.com', email: '', whatsapp: 'javascript:1', site: '' } }, achievements: [{ titulo: 'a', link: 'data:text/html,x' }], talks: [{ titulo: 't', link: 'https://ok.com' }] })
    expect(c.profile.links.github).toBe('')
    expect(c.profile.links.whatsapp).toBe('')
    expect(c.profile.links.linkedin).toBe('https://l.com')
    expect(c.achievements[0].link).toBeUndefined()
    expect(c.talks[0].link).toBe('https://ok.com')
  })
  it('tópicos extras: descarta sem título e limpa a lista', () => {
    const c = loadContent({ topics: [{ titulo: '', texto: 'x' }, { titulo: ' Hobbies ', texto: ' oi ', itens: ['a', '', 'b'] }] })
    expect(c.topics).toEqual([{ titulo: 'Hobbies', texto: 'oi', itens: ['a', 'b'] }])
  })
  it('projetos manuais (extraRepos) entram junto aos do GitHub', () => {
    const r = (name: string) => ({ name, language: null, description: 'd', html_url: 'https://g.com/x', homepage: null, topics: [], stargazers_count: 0, pushed_at: '' })
    const c = loadContent({ snapshot: { repos: [r('b')] }, extraRepos: [r('a')] })
    expect(c.projects.map((p) => p.name)).toEqual(['a', 'b'])
  })
})
