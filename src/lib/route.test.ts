import { describe, expect, it } from 'vitest'
import { assetUrl, detailHref, parseRoute, projectHref } from './route'

describe('parseRoute', () => {
  it('início', () => { for (const h of ['', '#', '#/']) expect(parseRoute(h)).toEqual({ page: 'home' }) })
  it('projeto, com nomes com ponto e acentos', () => {
    expect(parseRoute('#/projeto/telos')).toEqual({ page: 'project', name: 'telos' })
    expect(parseRoute(projectHref('aula17.08.26'))).toEqual({ page: 'project', name: 'aula17.08.26' })
  })
  it('âncoras comuns não mudam a rota', () => { expect(parseRoute('#conteudo')).toBeNull(); expect(parseRoute('#projetos')).toBeNull() })
  it('codificação inválida cai no início', () => expect(parseRoute('#/projeto/%E0%A4%A')).toEqual({ page: 'home' }))
})
describe('páginas de detalhe', () => {
  it('sobre, experiência, apresentação e tópico', () => {
    expect(parseRoute('#/sobre')).toEqual({ page: 'detalhe', kind: 'sobre', id: '' })
    expect(parseRoute(detailHref('experiencia', 'aprendiz-de-ti-continental'))).toEqual({ page: 'detalhe', kind: 'experiencia', id: 'aprendiz-de-ti-continental' })
    expect(parseRoute('#/apresentacao/x')).toEqual({ page: 'detalhe', kind: 'apresentacao', id: 'x' })
    expect(parseRoute('#/topico/%E0%A4%A')).toEqual({ page: 'home' })
  })
})
describe('assetUrl', () => {
  it('respeita a base e mantém URLs absolutas', () => {
    expect(assetUrl('projects/a.svg', '/repo/')).toBe('/repo/projects/a.svg')
    expect(assetUrl('/projects/a.svg', '/')).toBe('/projects/a.svg')
    expect(assetUrl('https://x.com/a.png', '/repo/')).toBe('https://x.com/a.png')
  })
})
