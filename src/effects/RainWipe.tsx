import { useEffect, useMemo, useState } from 'react'

const GL = 'アイウエオカキクサシスセタチツテナニヌネ0123456789'
// determinístico por (disparo, coluna): sem Math.random durante o render
const mk = (seed: number) => Array.from({ length: 18 }, (_, k) => GL[(seed * 31 + k * 17 + k * k) % GL.length]).join('\n')

/** E5: colunas de glifos varrem a tela (≤700 ms, só transform/opacity) e a seção é revelada no meio. */
export function RainWipe({ trigger }: { trigger: number }) {
  const [doneFor, setDoneFor] = useState(0)
  const cols = useMemo(() => {
    if (!trigger) return []
    const n = window.innerWidth < 768 ? 12 : 28
    return Array.from({ length: n }, (_, i) => ({ id: trigger * 100 + i, text: mk(trigger * 7 + i), delay: (i * 37 + trigger * 13) % 160 }))
  }, [trigger])
  useEffect(() => {
    if (!trigger) return
    const t = window.setTimeout(() => setDoneFor(trigger), 720)
    return () => clearTimeout(t)
  }, [trigger])
  if (!trigger || doneFor === trigger) return null
  return (
    <div className="wipe" aria-hidden="true">
      {cols.map((c, i) => (
        <span key={c.id} style={{ left: `${(i / cols.length) * 100}%`, width: `${100 / cols.length}%`, animationDelay: `${c.delay}ms` }}>{c.text}</span>
      ))}
    </div>
  )
}
