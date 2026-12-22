// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dismissBoot } from './boot'

afterEach(() => { vi.useRealTimers(); document.body.innerHTML = '' })

describe('dismissBoot', () => {
  it('sem #boot não faz nada', () => expect(() => dismissBoot()).not.toThrow())
  it('esconde e remove o #boot quando a página já carregou', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div id="boot"></div>'
    Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true })
    dismissBoot()
    vi.advanceTimersByTime(50)
    expect(document.getElementById('boot')?.classList.contains('done')).toBe(true)
    vi.advanceTimersByTime(400)
    expect(document.getElementById('boot')).toBeNull()
  })
  it('a trava de segurança remove o #boot mesmo sem o evento load', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div id="boot"></div>'
    Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true })
    dismissBoot()
    vi.advanceTimersByTime(10500)
    expect(document.getElementById('boot')).toBeNull()
  })
})
