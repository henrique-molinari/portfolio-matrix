import { describe, expect, it } from 'vitest'
import { initialTaps, registerTap } from './secretTap'

const run = (times: number[]) => times.reduce((a, t) => ({ ...registerTap(a.state, t), prev: a.fired }), { state: initialTaps, fired: false, prev: false })

describe('registerTap', () => {
  it('10 toques rápidos disparam', () => expect(run(Array.from({ length: 10 }, (_, i) => i * 200)).fired).toBe(true))
  it('9 toques não disparam', () => expect(run(Array.from({ length: 9 }, (_, i) => i * 200)).fired).toBe(false))
  it('pausa longa reinicia a contagem', () => {
    const t = [...Array.from({ length: 6 }, (_, i) => i * 200), 5000, ...Array.from({ length: 3 }, (_, i) => 5200 + i * 200)]
    expect(run(t).fired).toBe(false)
  })
  it('depois de disparar, recomeça do zero', () => {
    const r = run(Array.from({ length: 11 }, (_, i) => i * 200))
    expect(r.fired).toBe(false)
    expect(r.state.n).toBe(1)
  })
})
