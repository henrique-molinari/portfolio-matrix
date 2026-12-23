import { describe, expect, it } from 'vitest'
import { FALL, fallSpeed } from './curtain'

const seconds = (rows: number, start: number, luck: number) => (rows - start) / fallSpeed(rows, start, luck) / 60

describe('fallSpeed', () => {
  it('a descida leva o mesmo tempo no celular e no computador', () => {
    for (const rows of [40, 68, 135]) {
      expect(seconds(rows, -3, 0)).toBeCloseTo(FALL.min)
      expect(seconds(rows, -3, 1)).toBeCloseTo(FALL.max)
    }
  })
})
