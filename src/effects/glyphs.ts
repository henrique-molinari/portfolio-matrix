const GLYPHS = Array.from({ length: 0x60 }, (_, i) => String.fromCharCode(0x30a0 + i)).join('') + '0123456789:=*+<>|'
export const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
