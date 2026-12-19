import { useEffect, useState } from 'react'

const Q = '(prefers-reduced-motion: reduce)'
export function useReducedMotion(): boolean {
  const [r, setR] = useState(() => (typeof matchMedia === 'function' ? matchMedia(Q).matches : false))
  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const m = matchMedia(Q)
    const on = () => setR(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}
