import type { Scheme } from '../lib/theme'
import { MoonIcon, SunIcon } from './Icons'
import { t } from '../i18n'

/** Alterna entre o modo claro e o escuro (fica na barra superior do visual comercial). */
export function ThemeToggle({ scheme, onToggle }: { scheme: Scheme; onToggle: (from: Element) => void }) {
  const dark = scheme === 'dark'
  return (
    <button type="button" className="icon-btn" onClick={(e) => onToggle(e.currentTarget)} aria-pressed={dark} aria-label={t('Modo escuro')} title={dark ? t('Mudar para o modo claro') : t('Mudar para o modo escuro')}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
