/** Aparência do site: dois modos comerciais (claro/escuro) e o modo Matrix, que se sobrepõe a eles. */
export type Scheme = 'light' | 'dark'
export type Look = Scheme | 'matrix'

export const SCHEME_KEY = 'pm_scheme'
export const MATRIX_KEY = 'pm_matrix'

export const isScheme = (v: unknown): v is Scheme => v === 'light' || v === 'dark'

/** Escolha feita nesta aba; toda visita nova abre no modo escuro. */
export function initialScheme(stored: string | null): Scheme {
  return isScheme(stored) ? stored : 'dark'
}

export const lookOf = (scheme: Scheme, matrix: boolean): Look => (matrix ? 'matrix' : scheme)

/** Cor da barra do navegador no celular. */
export const THEME_COLOR: Record<Look, string> = { light: '#f4f8ee', dark: '#09120c', matrix: '#000000' }

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* sem storage: vale só nesta visita */ } }

const readTab = (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } }
export const loadScheme = (): Scheme => initialScheme(readTab(SCHEME_KEY))
export const loadMatrix = (): boolean => read(MATRIX_KEY) === '1'
export const saveScheme = (s: Scheme) => { try { sessionStorage.setItem(SCHEME_KEY, s) } catch { /* sem storage: vale só até recarregar */ } }
export const saveMatrix = (on: boolean) => write(MATRIX_KEY, on ? '1' : null)

/** Aplica o visual no <html> (atributo que o CSS usa) e na cor da barra do navegador. */
export function applyLook(look: Look) {
  document.documentElement.dataset.theme = look
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[look])
}
