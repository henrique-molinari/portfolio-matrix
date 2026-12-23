import { useEffect, useState } from 'react'
import { typedAt } from './pill'

/**
 * Fala do personagem como um terminal: o texto é digitado quando `on`. O que ainda não foi digitado continua no lugar,
 * invisível, para o balão nascer do tamanho final. Leitores de tela recebem a frase inteira de uma vez.
 */
export function TerminalBubble({ text, on, still }: { text: string; on: boolean; still: boolean }) {
  const [typed, setTyped] = useState(0)
  useEffect(() => {
    if (!on || still) return
    let raf = 0, start = 0
    const tick = (now: number) => {
      start ||= now
      const n = typedAt(now - start, text.length)
      setTyped(n)
      if (n < text.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); setTyped(0) }
  }, [on, still, text])
  const n = still ? text.length : typed
  return (
    <div className="term">
      <div className="term-bar" aria-hidden="true">terminal</div>
      <p>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true"><b>&gt; </b>{text.slice(0, n)}<i /><span className="term-rest">{text.slice(n)}</span></span>
      </p>
    </div>
  )
}
