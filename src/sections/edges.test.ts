import { describe, expect, it } from 'vitest'
import { edges } from './edges'

describe('edges', () => {
  it('só avança no começo, só volta no fim', () => {
    expect(edges(0, 900, 2000)).toEqual({ prev: false, next: true })
    expect(edges(500, 900, 2000)).toEqual({ prev: true, next: true })
    expect(edges(1098, 900, 2000)).toEqual({ prev: true, next: false })
  })
  it('sem sobra, nenhuma seta', () => expect(edges(0, 900, 900)).toEqual({ prev: false, next: false }))
})
