import { t, type Lang } from '../i18n'

/** Interruptor de idioma PT/EN, na barra superior. Ligado = inglês. */
export function LangSwitch({ lang, onToggle }: { lang: Lang; onToggle: () => void }) {
  const en = lang === 'en'
  return (
    <button type="button" role="switch" className="lang-switch" aria-checked={en} aria-label="English" title={t('Mudar o idioma para inglês')} onClick={onToggle}>
      <span aria-hidden="true">PT</span><span aria-hidden="true">EN</span>
    </button>
  )
}
