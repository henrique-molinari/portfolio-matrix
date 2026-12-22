import { describe, expect, it } from 'vitest'
import { initialScheme, isScheme, lookOf } from './theme'

describe('initialScheme', () => {
  it('a escolha salva vale', () => {
    expect(initialScheme('light')).toBe('light')
    expect(initialScheme('dark')).toBe('dark')
  })
  it('sem escolha (ou com valor inválido), abre no modo escuro', () => {
    expect(initialScheme(null)).toBe('dark')
    expect(initialScheme('matrix')).toBe('dark')
  })
})
describe('lookOf / isScheme', () => {
  it('Matrix se sobrepõe ao modo claro/escuro', () => {
    expect(lookOf('light', true)).toBe('matrix')
    expect(lookOf('dark', false)).toBe('dark')
  })
  it('isScheme só aceita light e dark', () => { expect(isScheme('dark')).toBe(true); expect(isScheme('matrix')).toBe(false) })
})
