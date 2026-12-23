import { describe, expect, it } from 'vitest'
import { bandFor, headAt, oldClip } from './rainfront'

describe('cortina', () => {
  it('no fim da descida a faixa inteira saiu da tela, no celular e no computador', () => {
    for (const rows of [40, 68, 135]) expect(headAt(rows, -3, 2, 2) - bandFor(rows)).toBeCloseTo(rows)
  })
  it('o site antigo começa inteiro e some conforme a ponta desce', () => {
    expect(oldClip([0, 0], 20, 10, 100)).toBe('polygon(0px 0px,20px 0px,20px 0px,40px 0px,40px 100px,0px 100px)')
    expect(oldClip([bandFor(10) / 2 + 3, 99], 20, 10, 100)).toBe('polygon(0px 30px,20px 30px,20px 100px,40px 100px,40px 100px,0px 100px)')
  })
})
