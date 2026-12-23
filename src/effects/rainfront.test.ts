import { describe, expect, it } from 'vitest'
import { DURATION, REACH, SWELL, bandFor, cover, frontAt, streak, oldClip, swell, veil } from './rainfront'

describe('cortina', () => {
  it('começa fora da tela e termina com a faixa toda para baixo, no celular e no computador', () => {
    for (const rows of [50, 83, 135]) {
      expect(frontAt(rows, 0) + SWELL).toBeLessThanOrEqual(0)
      expect(frontAt(rows, DURATION) - SWELL - bandFor(rows)).toBeCloseTo(rows)
    }
  })
  it('a frente só desce e a ondulação não passa do limite', () => {
    for (let t = .1; t <= DURATION; t += .1) expect(frontAt(50, t)).toBeGreaterThan(frontAt(50, t - .1))
    for (let x = 0; x < 2000; x += 7) expect(Math.abs(swell(x, 1.7))).toBeLessThanOrEqual(SWELL)
  })
  it('o véu está fechado onde o site antigo é recortado e some nas duas pontas', () => {
    expect(veil(bandFor(50) / 2, bandFor(50))).toBe(1)
    expect(veil(-20, 30)).toBe(0)
    expect(veil(30, 30)).toBe(0)
  })
  it('os fios caem o tempo todo dentro da faixa e somem nas pontas', () => {
    for (let t = 0; t < DURATION; t += .05) { const d = streak(t, .4, 30, 30); expect(d).toBeGreaterThanOrEqual(-REACH); expect(d).toBeLessThanOrEqual(30) }
    expect(streak(.1, 0, 30, 30)).toBeLessThan(streak(0, 0, 30, 30))
    expect(cover(-REACH, 30)).toBe(0)
    expect(cover(30, 30)).toBe(0)
    expect(cover(10, 30)).toBe(1)
  })
  it('o recorte fica dentro da tela', () => {
    expect(oldClip([[0, -5], [20, 130]], 20, 100)).toBe('polygon(0px 0px,20px 100px,20px 100px,0px 100px)')
  })
})
