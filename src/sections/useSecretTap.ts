import { useRef } from 'react'
import { initialTaps, registerTap, type TapState } from '../lib/secretTap'

/** Gesto secreto: 10 cliques rápidos no elemento chamam `onSecret` (sem nenhuma pista visual). */
export function useSecretTap(onSecret: () => void) {
  const taps = useRef<TapState>(initialTaps)
  return () => {
    const r = registerTap(taps.current, Date.now())
    taps.current = r.state
    if (r.fired) onSecret()
  }
}
