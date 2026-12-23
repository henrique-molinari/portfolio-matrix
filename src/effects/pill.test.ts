import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUBBLE, cameraAt, framesFor, layoutFor, PX, sheetsAt, type Script } from './pill'

const s = JSON.parse(readFileSync('public/pill/cena.json', 'utf8')) as Script

describe('cena da pílula', () => {
  it('o personagem nunca salta nem recua: no máximo 8 px da arte (4 na tela) por quadro', () => {
    for (let i = 1; i < s.seq.length; i++) {
      const d = s.seq[i][1] - s.seq[i - 1][1]
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(8)
    }
  })
  it('o roteiro aponta para a versão certa das imagens', () => {
    const md5 = createHash('md5')
    for (let i = 0; i < s.sheets; i++) md5.update(readFileSync(`public/pill/cena-${i}.webp`))
    expect(s.v).toBe(md5.digest('hex').slice(0, 8))
  })
  it('as planilhas são usadas em ordem: basta ter a atual e a próxima abertas', () => {
    let last = 0
    for (let k = 0; k < s.seq.length; k++) for (const i of sheetsAt(s, k)) {
      expect(i).toBeGreaterThanOrEqual(last - 1)
      expect(i).toBeLessThanOrEqual(last + 1)
      last = Math.max(last, i)
    }
    expect(last).toBe(s.sheets - 1)
  })
  it('é curta: menos de 5 segundos do portal à pílula', () => {
    expect(s.seq.length / s.fps).toBeLessThan(5)
  })
  it('em qualquer largura ele termina inteiro no palco e, no computador, com lugar para o balão', () => {
    for (let w = 320; w <= 1600; w += 20) {
      const l = layoutFor(s, w), last = s.seq[s.seq.length - 1][1]
      expect(l.origin + last - cameraAt(s, l, last)).toBe(l.end)
      expect(l.end).toBeGreaterThan(220)
      expect((l.end + 220) * PX).toBeLessThanOrEqual(w + 2)
      if (!l.narrow) expect((l.end + 240) * PX + BUBBLE).toBeLessThanOrEqual(w)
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
