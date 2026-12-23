import { describe, expect, it, vi } from 'vitest'
import { bubble, bubbleRadius } from './bubble'

describe('bubbleRadius', () => {
  it('alcança o canto mais distante', () => {
    expect(bubbleRadius(0, 0, 300, 400)).toBe(500)
    expect(bubbleRadius(300, 0, 300, 400)).toBe(500)
    expect(bubbleRadius(150, 200, 300, 400)).toBe(250)
  })
})

describe('bubble', () => {
  it('sem View Transitions aplica a troca direto', () => {
    const update = vi.fn()
    bubble({} as Element, update)
    expect(update).toHaveBeenCalledOnce()
  })
})
