import { describe, expect, it } from 'vitest'
import { emblemGrid } from './emblem'

describe('emblemGrid', () => {
  it('é determinístico e 5x5 simétrico', () => {
    const g = emblemGrid('telos')
    expect(g).toEqual(emblemGrid('telos'))
    expect(g).toHaveLength(5)
    for (const r of g) { expect(r).toHaveLength(5); expect(r[0]).toBe(r[4]); expect(r[1]).toBe(r[3]) }
  })
  it('nomes diferentes dão padrões diferentes', () => {
    expect(JSON.stringify(emblemGrid('telos'))).not.toBe(JSON.stringify(emblemGrid('universo-kart')))
  })
  it('nunca fica vazio', () => expect(emblemGrid('').flat().some(Boolean)).toBe(true))
})
