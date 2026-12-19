import { describe, expect, it } from 'vitest'
import { decodeDuration, decodeFrame } from './decode'

const r = () => 0.5
describe('decodeFrame', () => {
  it('progresso 0 embaralha tudo menos espaços, mesmo tamanho', () => {
    const o = decodeFrame('olá mundo', 0, r)
    expect(o).toHaveLength(9)
    expect(o[3]).toBe(' ')
    expect(o).not.toContain('o')
  })
  it('progresso 1 devolve o texto final', () => expect(decodeFrame('Projetos', 1, r)).toBe('Projetos'))
  it('revela da esquerda para a direita', () => {
    const o = decodeFrame('abcdefgh', 0.5, r)
    expect(o.slice(0, 4)).toBe('abcd')
    expect(o.slice(4)).not.toMatch(/[efgh]/)
  })
  it('limita progresso fora de 0..1 e aceita texto vazio', () => {
    expect(decodeFrame('ab', 9, r)).toBe('ab')
    expect(decodeFrame('', 0.5, r)).toBe('')
  })
  it('duração fica entre 150 e 600 ms', () => {
    expect(decodeDuration(0)).toBe(150)
    expect(decodeDuration(1000)).toBe(600)
  })
})
