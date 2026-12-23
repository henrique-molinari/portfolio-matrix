import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { at, BUBBLE, cameraAt, framesFor, layoutFor, lengthOf, loopWidth, PX, type Script } from './pill'

const s = JSON.parse(readFileSync('public/pill/cena.json', 'utf8')) as Script

describe('cena da pílula', () => {
  it('o personagem nunca salta: no máximo 2 px nativos por quadro, também na emenda dos ciclos', () => {
    for (const loops of [0, 1, 2]) {
      let last = at(s, loops, 0).x
      for (let i = 1; i < lengthOf(s, loops); i++) {
        const { x } = at(s, loops, i)
        expect(x - last).toBeGreaterThanOrEqual(0)
        expect(x - last).toBeLessThanOrEqual(2)
        last = x
      }
      expect(at(s, loops, 1e9).k).toBe(s.seq.length - 1)
    }
  })
  it('o ciclo de caminhada fecha exatamente no mesmo desenho', () => {
    expect(s.seq[s.loop[0]][0]).toBe(s.seq[s.loop[1]][0])
    expect(loopWidth(s)).toBeGreaterThan(0)
  })
  it('em qualquer largura ele termina inteiro no palco e, no computador, com lugar para o balão', () => {
    for (let w = 320; w <= 1600; w += 20) {
      const l = layoutFor(s, w)
      const last = at(s, l.loops, 1e9).x
      expect(l.origin + last - cameraAt(s, l, last)).toBe(l.end)
      expect(l.end).toBeGreaterThan(55)
      expect((l.end + 55) * PX).toBeLessThanOrEqual(w + 2)
      if (!l.narrow) expect((l.end + 60) * PX + BUBBLE).toBeLessThanOrEqual(w)
    }
  })
  it('a câmera só anda para a frente e o personagem não sai do quadro', () => {
    for (const w of [360, 700, 1100]) {
      const l = layoutFor(s, w)
      let cam = 0
      for (let i = 0; i < lengthOf(s, l.loops); i++) {
        const { x } = at(s, l.loops, i), c = cameraAt(s, l, x)
        expect(c).toBeGreaterThanOrEqual(cam)
        expect(l.origin + x - c).toBeLessThan(l.w)
        cam = c
      }
      expect(cam).toBe(l.pan)
    }
  })
  it('em telas de 60 e 120 Hz o avanço é exato, mesmo com oscilação do relógio', () => {
    for (const dt of [15.9, 16.6, 17.4]) expect(framesFor(dt, 60)).toBe(1)
    expect(framesFor(8.33, 60)).toBe(.5)
    expect(framesFor(33.3, 60)).toBe(2)
    expect(framesFor(5000, 60)).toBeLessThanOrEqual(3) // engasgo não vira salto
  })
})
