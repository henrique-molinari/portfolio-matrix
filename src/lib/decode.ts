const POOL = '01#$%&*+<>?/\\|=~^:;'

/** Texto parcialmente decodificado: o prefixo (progress 0..1) já é final, o resto embaralha.
 *  Só ASCII (mesma largura em fonte mono → sem layout shift). Espaços são preservados. */
export function decodeFrame(text: string, progress: number, rand: () => number = Math.random): string {
  const p = Math.min(1, Math.max(0, progress))
  const cut = Math.floor(p * text.length)
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    out += i < cut || c === ' ' ? c : POOL[Math.floor(rand() * POOL.length) % POOL.length]
  }
  return out
}

/** Duração de 150 a 600 ms conforme o tamanho do texto. */
export function decodeDuration(len: number): number {
  return Math.min(600, Math.max(150, 150 + len * 15))
}
