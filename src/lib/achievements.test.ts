import { describe, expect, it } from 'vitest'
import { withIds } from './achievements'
import { slugify } from './text'
import { achievementHref, parseRoute } from './route'

describe('slugify', () => {
  it('tira acentos e símbolos', () => expect(slugify('Soluções IoT para a PackBag')).toBe('solucoes-iot-para-a-packbag'))
  it('limita o tamanho sem deixar hífen no fim', () => expect(slugify('a'.repeat(59) + ' b c', 60)).toBe('a'.repeat(59)))
})
describe('withIds', () => {
  it('ids únicos mesmo com títulos repetidos', () => {
    expect(withIds([{ titulo: 'Feito' }, { titulo: 'Feito' }, { titulo: '???' }]).map((x) => x.id)).toEqual(['feito', 'feito-2', 'feito-3'])
  })
})
describe('rota do feito', () => {
  it('ida e volta', () => expect(parseRoute(achievementHref('solucoes-iot'))).toEqual({ page: 'feito', id: 'solucoes-iot' }))
  it('codificação inválida cai no início', () => expect(parseRoute('#/feito/%E0%A4%A')).toEqual({ page: 'home' }))
})
