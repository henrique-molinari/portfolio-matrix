import { describe, expect, it } from 'vitest'
import { findTech, logoColor } from './tech'

describe('findTech', () => {
  it('acha sem diferenciar maiúsculas e por apelido', () => {
    expect(findTech('postgresql')?.nome).toBe('PostgreSQL')
    expect(findTech('Postgres')?.nome).toBe('PostgreSQL')
    expect(findTech('spring boot')?.nome).toBe('Spring Boot')
  })
  it('Java e AWS usam arquivo; o resto usa caminho SVG', () => {
    expect(findTech('Java')?.src).toBeTruthy()
    expect(findTech('AWS')?.src).toBeTruthy()
    expect(findTech('React')?.path).toBeTruthy()
  })
  it('desconhecida vira null', () => expect(findTech('Cobol')).toBeNull())
})

describe('logoColor', () => {
  it('clareia marcas escuras e mantém as claras', () => {
    expect(logoColor('181717')).toBe('e8fff0')
    expect(logoColor('61DAFB')).toBe('61DAFB')
  })
  it('Git e GitHub têm logo', () => { expect(findTech('Git')?.path).toBeTruthy(); expect(findTech('GitHub')?.hex).toBe('e8fff0') })
})
