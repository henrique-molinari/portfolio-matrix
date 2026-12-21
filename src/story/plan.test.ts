import { describe, expect, it } from 'vitest'
import { linkLabel, storyPlan, projectSlideMs } from './plan'
import { parseRoute } from '../lib/route'

describe('story', () => {
  it('rota #/story', () => expect(parseRoute('#/story')).toEqual({ page: 'story' }))
  it('plano: 7 cenas e a de projetos cresce com a quantidade', () => {
    const a = storyPlan(6, 2), b = storyPlan(7, 2)
    expect(a).toHaveLength(7)
    expect(b[3] - a[3]).toBe(projectSlideMs)
  })
  it('linkLabel tira protocolo e barra final', () => {
    expect(linkLabel('https://github.com/henrique-molinari/')).toBe('github.com/henrique-molinari')
    expect(linkLabel('texto solto')).toBe('texto solto')
  })
})
