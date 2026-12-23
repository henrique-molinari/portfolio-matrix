import { describe, expect, it } from 'vitest'
import { buildTimeline, frameAt, isDone, offsetAt, PILL, spritePos } from './pill'

describe('animação da pílula', () => {
  it('começa no portal e termina no último quadro, parado', () => {
    const tl = buildTimeline(400, 1.2)
    expect(frameAt(tl, 0)).toBe(0)
    expect(frameAt(tl, tl.total + 5000)).toBe(PILL.frames - 1)
    expect(isDone(tl, 0)).toBe(false)
    expect(isDone(tl, tl.total)).toBe(true)
  })
  it('percorre exatamente a distância, sem recuar e sem saltos grandes entre dois instantes de 16 ms', () => {
    for (const dist of [0, 120, 400, 900]) {
      const tl = buildTimeline(dist, 1.2)
      let last = 0, maxStep = 0
      for (let t = 0; t <= tl.total; t += 16) {
        const o = offsetAt(tl, t)
        expect(o).toBeGreaterThanOrEqual(last - 1e-9)
        maxStep = Math.max(maxStep, o - last)
        last = o
      }
      expect(offsetAt(tl, tl.total)).toBeCloseTo(dist, 3)
      expect(maxStep).toBeLessThan(5) // ~ 300 px/s no máximo: nada de teletransporte
    }
  })
  it('só anda quando o quadro é de caminhada', () => {
    const tl = buildTimeline(500, 1.2)
    for (let i = 1; i < tl.steps.length; i++) {
      const t0 = (i - 1) * tl.frameMs + 1, t1 = i * tl.frameMs - 1
      if (!tl.steps[i - 1].moving && !tl.steps[i].moving) expect(offsetAt(tl, t1)).toBeCloseTo(offsetAt(tl, t0), 6)
    }
  })
  it('distância maior repete o ciclo mais vezes e a velocidade fica perto da do passo', () => {
    const a = buildTimeline(200, 1.2), b = buildTimeline(900, 1.2)
    expect(b.loops).toBeGreaterThan(a.loops)
    const stepV = (PILL.stride * 1.2) / (4 * a.frameMs)
    expect(b.v / stepV).toBeGreaterThan(0.75)
    expect(b.v / stepV).toBeLessThan(1.3)
  })
  it('posição na planilha em %: primeiro e último quadro, e uma célula do meio', () => {
    expect(spritePos(0)).toEqual({ x: 0, y: 0 })
    expect(spritePos(PILL.frames - 1)).toEqual({ x: 100, y: 100 })
    expect(spritePos(8)).toEqual({ x: 0, y: (1 / 7) * 100 })
    expect(spritePos(999)).toEqual(spritePos(PILL.frames - 1))
  })
})
