import { describe, expect, it } from 'vitest'
import { visibleSections, type SectionData } from './sections'

const empty: SectionData = { profile: { sobre: '', links: { github: '', email: '' } }, projects: [], achievements: [], experience: [], talks: [], skills: [] }
const ids = (d: SectionData) => visibleSections(d).map((s) => s.id)

describe('visibleSections', () => {
  it('sem dados nenhuma seção aparece', () => expect(ids(empty)).toEqual([]))
  it('mostra só as seções com dados, em ordem fixa', () => {
    const d = { ...empty, talks: [1], projects: [1], profile: { sobre: 'oi', links: { github: 'g', email: '' } } }
    expect(ids(d)).toEqual(['sobre', 'projetos', 'apresentacoes', 'contato'])
  })
})

describe('tópicos extras', () => {
  it('entram antes do contato, com id e rótulo', () => {
    const d = { ...empty, profile: { sobre: 'oi', links: { github: 'g', email: '' } }, topics: [{ titulo: 'Hobbies' }] }
    expect(visibleSections(d)).toEqual([{ id: 'sobre', label: 'sobre' }, { id: 'topico-1', label: 'hobbies' }, { id: 'contato', label: 'contato' }])
  })
})
