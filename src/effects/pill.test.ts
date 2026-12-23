import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUBBLE, cameraAt, framesFor, layoutFor, pixelFor, PX, TYPE_MS, typedAt, type Script } from './pill'

const s = JSON.parse(readFileSync('public/pill/cena.json', 'utf8')) as Script

describe('cena da pílula', () => {
  it('o personagem nunca salta nem recua: no máximo 2 px da arte por quadro', () => {
    for (let i = 1; i < s.seq.length; i++) {
      const d = s.seq[i][1] - s.seq[i - 1][1]
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(2)
    }
  })
  it('o roteiro aponta para a versão certa da imagem', () => {
    expect(s.v).toBe(createHash('md5').update(readFileSync('public/pill/cena.webp')).digest('hex').slice(0, 8))
    expect(s.vb).toBe(createHash('md5').update(readFileSync('public/pill/cena-azul.webp')).digest('hex').slice(0, 8))
  })
  it('cada px da arte ocupa um número inteiro de pixels do aparelho, sem passar do tamanho do palco', () => {
    for (const dpr of [1, 1.25, 1.5, 2, 2.625, 3]) {
      const n = pixelFor(dpr) * dpr
      expect(n).toBeCloseTo(Math.round(n), 6)
      expect(pixelFor(dpr)).toBeLessThanOrEqual(PX + .02)
      expect(pixelFor(dpr)).toBeGreaterThanOrEqual(PX * .75)
    }
  })
  it('é curta: menos de 5 segundos do portal à pílula', () => {
    expect(s.seq.length / s.fps).toBeLessThan(5)
  })
  it('em qualquer largura ele termina inteiro no palco e, no computador, com lugar para o balão', () => {
    for (let w = 320; w <= 1600; w += 20) {
      const l = layoutFor(s, w), last = s.seq[s.seq.length - 1][1]
      expect(l.origin + last - cameraAt(s, l, last)).toBe(l.end)
      expect(l.end).toBeGreaterThan(55)
      expect((l.end + 55) * PX).toBeLessThanOrEqual(w + 2)
      if (!l.narrow) expect((l.end + 60) * PX + BUBBLE).toBeLessThanOrEqual(w)
    }
  })
  it('no computador ele para no meio do palco, sem mexer a câmera', () => {
    for (const w of [960, 1100]) expect(layoutFor(s, w)).toMatchObject({ end: w / PX / 2, pan: 0 })
  })
  it('a câmera só anda para a frente e o personagem não sai do quadro', () => {
    for (const w of [360, 700, 1100]) {
      const l = layoutFor(s, w)
      let cam = 0
      for (const [, x] of s.seq) {
        const c = cameraAt(s, l, x)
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

describe('typedAt', () => {
  it('digita um caractere por intervalo e para no fim da frase', () => {
    expect(typedAt(0, 10)).toBe(0)
    expect(typedAt(TYPE_MS * 3 + 1, 10)).toBe(3)
    expect(typedAt(TYPE_MS * 99, 10)).toBe(10)
  })
})
