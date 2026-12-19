/** Hash FNV-1a 32 bits. */
export function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}

/** Grade 5x5 simétrica (espelhada) determinística por nome. true = célula acesa. */
export function emblemGrid(name: string): boolean[][] {
  let h = hash(name)
  const rows: boolean[][] = []
  for (let y = 0; y < 5; y++) {
    const half = [0, 1, 2].map(() => { const b = (h & 1) === 1; h = (h >>> 1) | ((h & 1) << 31); h = Math.imul(h ^ 0x9e3779b9, 1) >>> 0; return b })
    rows.push([half[0], half[1], half[2], half[1], half[0]])
  }
  if (!rows.some((r) => r.some(Boolean))) rows[2][2] = true
  return rows
}
