import { describe, expect, it } from 'vitest'
import { initialScheme, isScheme, lookOf } from './theme'

describe('initialScheme', () => {
  it('a escolha salva vence o sistema', () => {
    expect(initialScheme('light', true)).toBe('light')
    expect(initialScheme('dark', false)).toBe('dark')
  })
  it('sem escolha, segue o sistema', () => {
    expect(initialScheme(null, true)).toBe('dark')
    expect(initialScheme(null, false)).toBe('light')
  })
  it('valor salvo inválido é ignorado', () => expect(initialScheme('matrix', false)).toBe('light'))
})
describe('lookOf / isScheme', () => {
  it('Matrix se sobrepõe ao modo claro/escuro', () => {
    expect(lookOf('dark', true)).toBe('matrix')
    expect(lookOf('dark', false)).toBe('dark')
  })
  it('isScheme só aceita light e dark', () => { expect(isScheme('dark')).toBe(true); expect(isScheme('matrix')).toBe(false) })
})
