import EN from '../content/en.json'
import { UI_EN } from './ui.en'

/**
 * Idioma do site. O português é a fonte; o inglês é um dicionário "texto em português → tradução".
 * O que não estiver no dicionário (ex.: texto recém-editado no painel) aparece em português.
 */
export type Lang = 'pt' | 'en'
export const LANG_KEY = 'pm_lang'
const DICT: Record<string, string> = { ...(EN as Record<string, string>), ...UI_EN }

const load = (): Lang => { try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'pt' } catch { return 'pt' } }
const mark = (l: Lang) => { if (typeof document !== 'undefined') document.documentElement.lang = l === 'en' ? 'en' : 'pt-BR' }

let lang: Lang = load()
mark(lang)
const listeners: (() => void)[] = []

export const getLang = () => lang
export const locale = () => (lang === 'en' ? 'en-US' : 'pt-BR')
/** Registra quem precisa refazer dados derivados quando o idioma muda. */
export const onLang = (fn: () => void) => { listeners.push(fn) }

export function setLang(next: Lang) {
  lang = next
  mark(next)
  try { localStorage.setItem(LANG_KEY, next) } catch { /* sem storage: vale só nesta visita */ }
  listeners.forEach((fn) => fn())
}

export const t = (text: string): string => (lang === 'en' ? DICT[text] ?? text : text)

/** Cópia com todos os textos traduzidos; chaves, números e textos sem tradução ficam como estão. */
export function translate<T>(value: T): T {
  if (typeof value === 'string') return t(value) as T
  if (Array.isArray(value)) return value.map(translate) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, translate(v)])) as T
  return value
}
