import type { Scheme } from '../lib/theme'
import { MoonIcon, SunIcon } from './Icons'

/** Alterna entre o modo claro e o escuro (fica na barra superior do visual comercial). */
export function ThemeToggle({ scheme, onToggle }: { scheme: Scheme; onToggle: (from: Element) => void }) {
  const dark = scheme === 'dark'
  return (
    <button type="button" className="icon-btn" onClick={(e) => onToggle(e.currentTarget)} aria-pressed={dark} aria-label="Modo escuro" title={dark ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
