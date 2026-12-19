import type { ReactNode } from 'react'
import { Decode } from '../effects/Decode'

export function Panel({ id, title, fx, children }: { id: string; title: string; fx: boolean; children: ReactNode }) {
  return (
    <section id={id} className="panel" aria-labelledby={`${id}-h`} tabIndex={-1}>
      <h2 id={`${id}-h`}><span className="p">&gt; </span><Decode text={title} enabled={fx} /></h2>
      {children}
    </section>
  )
}
