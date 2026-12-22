import type { Scheme } from '../lib/theme'
import { MoonIcon, SunIcon } from './Icons'

/** Alterna entre o modo claro e o escuro. Botão fixo no canto, visível só fora do modo Matrix. */
export function ThemeToggle({ scheme, onToggle }: { scheme: Scheme; onToggle: () => void }) {
  const dark = scheme === 'dark'
  return (
    <button type="button" className="theme-toggle" onClick={onToggle} aria-pressed={dark} aria-label="Modo escuro" title={dark ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
