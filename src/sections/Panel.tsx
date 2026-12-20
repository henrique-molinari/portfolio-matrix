import type { ReactNode } from 'react'

export function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="panel" aria-labelledby={`${id}-h`} tabIndex={-1}>
      <h2 id={`${id}-h`}><span className="p">&gt; </span>{title}</h2>
      {children}
    </section>
  )
}
