import { describe, expect, it } from 'vitest'
import { delta, niceMax, periodLabel, pointLabel, range, shift, todayIn } from './period'

describe('períodos do painel', () => {
  it('hoje é o dia de Brasília', () => expect(todayIn(Date.UTC(2026, 11, 21, 2))).toBe('2026-12-20'))
  it('dia, semana (segunda a domingo), mês e ano', () => {
    expect(range('dia', '2026-12-23')).toEqual({ de: '2026-12-23', ate: '2026-12-23' })
    expect(range('semana', '2026-12-23')).toEqual({ de: '2026-12-21', ate: '2026-12-27' })
    expect(range('semana', '2026-12-27')).toEqual({ de: '2026-12-21', ate: '2026-12-27' })
    expect(range('mes', '2028-02-10')).toEqual({ de: '2028-02-01', ate: '2028-02-29' })
    expect(range('ano', '2026-12-23')).toEqual({ de: '2026-01-01', ate: '2026-12-31' })
  })
  it('anda entre períodos sem pular meses', () => {
    expect(shift('dia', '2026-03-01', -1)).toBe('2026-02-28')
    expect(shift('semana', '2026-12-28', 1)).toBe('2027-01-04')
    expect(shift('mes', '2026-01-31', 1)).toBe('2026-02-01')
    expect(shift('ano', '2026-12-23', -1)).toBe('2025-01-01')
  })
  it('rótulos', () => {
    expect(periodLabel('mes', '2026-12-01', '2026-12-31')).toBe('dezembro de 2026')
    expect(periodLabel('semana', '2026-12-21', '2026-12-27')).toBe('21/12/2026 a 27/12/2026')
    expect(pointLabel('hora', '09').short).toBe('09h')
    expect(pointLabel('dia', '2026-12-05').short).toBe('05/12')
    expect(pointLabel('mes', '2026-03').short).toBe('mar/26')
  })
  it('variação e topo do eixo', () => {
    expect(delta(15, 10)).toBe('▲ 50% vs. período anterior')
    expect(delta(5, 10)).toBe('▼ 50% vs. período anterior')
    expect(delta(3, 0)).toBe('nada no período anterior')
    expect([niceMax(0), niceMax(7), niceMax(55), niceMax(100)]).toEqual([4, 8, 60, 100])
  })
})
