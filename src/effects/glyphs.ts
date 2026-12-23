const GLYPHS = Array.from({ length: 0x60 }, (_, i) => String.fromCharCode(0x30a0 + i)).join('') + '0123456789:=*+<>|'
export const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]

/** Tamanho do glifo e distância entre colunas (px). No celular o glifo é menor, com o mesmo número de colunas. */
export const rainMetrics = (width: number) => (width < 768 ? { size: 13, col: 25 } : { size: 16, col: 22 })
