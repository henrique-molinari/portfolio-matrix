import { afterEach, describe, expect, it } from 'vitest'
import { getLang, setLang, t, translate } from '.'
import { content } from '../content'
import { ACHIEVEMENTS } from '../sections/achievementList'
import { EXPERIENCES } from '../sections/detailList'
import { findTech } from '../lib/tech'
import en from '../content/en.json'

const DICT = en as Record<string, string>
afterEach(() => setLang('pt'))

describe('idioma', () => {
  it('começa em português e troca para inglês', () => {
    expect(getLang()).toBe('pt')
    expect(t('sobre')).toBe('sobre')
    setLang('en')
    expect(t('sobre')).toBe('about')
    expect(document.documentElement.lang).toBe('en')
  })
  it('texto sem tradução continua em português', () => {
    setLang('en')
    expect(translate({ a: ['texto novo do painel', 3] })).toEqual({ a: ['texto novo do painel', 3] })
  })
  it('todo o conteúdo do site tem versão em inglês', () => {
    const texts = [
      content.profile.headline, content.profile.sobre, content.profile.localizacao,
      ...content.experience.flatMap((e) => [e.cargo, e.resumo, e.descricao]),
      ...content.achievements.flatMap((a) => [a.titulo, a.data, a.descricao]),
      ...content.projects.flatMap((p) => { const d = content.details[p.name]; return d ? [d.resumo, d.status, d.nota, ...d.criei, ...d.conquistas] : [p.description] }),
      ...content.skills.map((g) => g.categoria),
    ].filter(Boolean) as string[]
    expect(texts.filter((x) => !DICT[x])).toEqual([])
  })
  it('o endereço das páginas não muda com o idioma, e o conteúdo muda', () => {
    const ids = () => [...ACHIEVEMENTS, ...EXPERIENCES].map((x) => x.id)
    const before = ids()
    setLang('en')
    expect(ids()).toEqual(before)
    expect(content.profile.localizacao).toBe('Minas Gerais, Brazil')
    expect(EXPERIENCES[0].cargo).toBe('IT Intern')
    setLang('pt')
    expect(content.profile.localizacao).toBe('Minas Gerais, Brasil')
  })
  it('as competências pessoais têm ícone nos dois idiomas', () => {
    for (const lang of ['pt', 'en'] as const) {
      setLang(lang)
      const group = content.skills[content.skills.length - 1]
      expect(group.itens).toHaveLength(8)
      expect(group.itens.filter((i) => !findTech(i))).toEqual([])
    }
  })
})
