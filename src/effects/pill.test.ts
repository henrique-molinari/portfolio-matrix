import { describe, expect, it } from 'vitest'
import { frameAt, isLastFrame, PILL, spritePos, walkProgress } from './pill'

describe('animação da pílula', () => {
  it('avança no ritmo do fps e para no último quadro', () => {
    expect(frameAt(0)).toBe(0)
    expect(frameAt(1000 / PILL.fps)).toBe(1)
    expect(frameAt(60_000)).toBe(PILL.frames - 1)
    expect(frameAt(-5)).toBe(0)
    expect(isLastFrame(frameAt(60_000))).toBe(true)
    expect(isLastFrame(frameAt(100))).toBe(false)
  })
  it('o personagem anda até o quadro walkEnd e depois fica parado', () => {
    expect(walkProgress(0)).toBe(0)
    expect(walkProgress(PILL.walkEnd)).toBe(1)
    expect(walkProgress(PILL.frames - 1)).toBe(1)
    expect(walkProgress(PILL.walkEnd / 2)).toBeCloseTo(0.5)
  })
  it('posição na planilha em %: primeiro e último quadro, e uma célula do meio', () => {
    expect(spritePos(0)).toEqual({ x: 0, y: 0 })
    expect(spritePos(PILL.frames - 1)).toEqual({ x: 100, y: 100 })
    expect(spritePos(8)).toEqual({ x: 0, y: (1 / 3) * 100 })
    expect(spritePos(99)).toEqual(spritePos(PILL.frames - 1)) // fora do intervalo: trava no último
  })
})
