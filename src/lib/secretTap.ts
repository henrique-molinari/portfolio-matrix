/** Gesto secreto: `count` toques seguidos, cada um até `gapMs` depois do anterior. */
export interface TapState { n: number; last: number }
export const initialTaps: TapState = { n: 0, last: 0 }

/** Registra um toque em `now`; `fired` é true quando o gesto completa (e o contador reinicia). */
export function registerTap(s: TapState, now: number, count = 10, gapMs = 700): { state: TapState; fired: boolean } {
  const n = s.n > 0 && now - s.last <= gapMs ? s.n + 1 : 1
  return n >= count ? { state: initialTaps, fired: true } : { state: { n, last: now }, fired: false }
}
