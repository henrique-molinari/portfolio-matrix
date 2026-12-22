import { useEffect, useState } from 'react'

/** Troca de visual (comercial ↔ Matrix): um fade escuro simples, sem glifos. Só transform/opacity. */
export function Veil({ trigger }: { trigger: number }) {
  const [doneFor, setDoneFor] = useState(0)
  useEffect(() => {
    if (!trigger) return
    const t = window.setTimeout(() => setDoneFor(trigger), 620)
    return () => clearTimeout(t)
  }, [trigger])
  if (!trigger || doneFor === trigger) return null
  return <div className="veil" aria-hidden="true" key={trigger} />
}
