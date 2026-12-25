import { publicUrl } from './shared'
import { t } from '../i18n'

/** Logo da empresa (arquivo em public/, definido no campo `logo`); sem arquivo, mostra a inicial. */
export function CompanyLogo({ nome, logo }: { nome: string; logo?: string }) {
  return <span className="clogo" aria-hidden="true">{logo ? <img src={publicUrl(logo)} alt="" loading="lazy" /> : <b>{nome.trim().charAt(0).toUpperCase()}</b>}</span>
}

export const period = (x: { inicio?: string; fim?: string; periodo?: string; local?: string }) =>
  [x.periodo || (x.inicio ? `${x.inicio} – ${x.fim || t('atual')}` : ''), x.local].filter(Boolean).join(' · ')
