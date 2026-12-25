import { findTech } from '../lib/tech'
import { publicUrl } from './shared'

/** Etiqueta de tecnologia: logo (quando existe) + nome. O logo é decorativo; o nome fica em texto. */
export function TechTag({ nome }: { nome: string }) {
  const t = findTech(nome)
  return (
    <li className="tech">
      {t?.path && <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" style={{ fill: t.accent ? 'var(--accent)' : t.dark ? 'var(--ico-dark)' : `#${t.hex}` }}><path d={t.path} /></svg>}
      {t?.src && <img src={publicUrl(t.src)} alt="" width="20" height="20" loading="lazy" />}
      <span>{nome}</span>
    </li>
  )
}
