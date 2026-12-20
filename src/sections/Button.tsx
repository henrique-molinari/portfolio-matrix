import type { ReactNode } from 'react'
import { ext } from './shared'

interface ButtonProps {
  /** `solid` é a ação principal; `outline` é o padrão de todos os outros botões. */
  variant?: 'solid' | 'outline'
  size?: 'md' | 'sm'
  icon?: ReactNode
  iconAfter?: ReactNode
  /** Abre em nova aba, sem expor window.opener. */
  external?: boolean
  /** Sem href vira um rótulo decorativo com a mesma aparência (ex.: "ver detalhes" dentro de um cartão clicável). */
  href?: string
  children: ReactNode
}

/** Botão único do site: todo botão ou link com aparência de botão passa por aqui. */
export function Button({ variant = 'outline', size = 'md', icon, iconAfter, external, href, children }: ButtonProps) {
  const className = ['btn', variant === 'solid' && 'solid', size === 'sm' && 'sm'].filter(Boolean).join(' ')
  const inner = <>{icon}{children}{iconAfter}</>
  if (!href) return <span className={className} aria-hidden="true">{inner}</span>
  return <a className={className} href={href} {...(external ? ext : {})}>{inner}</a>
}
