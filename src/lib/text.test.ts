import { describe, expect, it } from 'vitest'
import { formatMonthYear, shortText } from './text'

describe('shortText', () => {
  it('fica com a primeira frase', () => expect(shortText('Primeira. Segunda.')).toBe('Primeira.'))
  it('texto sem ponto é mantido', () => expect(shortText('sem ponto')).toBe('sem ponto'))
  it('corta frases longas com reticências', () => {
    const out = shortText('a'.repeat(300), 50)
    expect(out).toHaveLength(48)
    expect(out.endsWith('…')).toBe(true)
  })
})
describe('formatMonthYear', () => {
  it('vazio ou inválido → vazio', () => {
    expect(formatMonthYear('')).toBe('')
    expect(formatMonthYear('não-é-data')).toBe('')
  })
  it('formata mês e ano', () => {
    expect(formatMonthYear('2026-03-15T12:00:00Z', 'long')).toBe('março de 2026')
  })
})
