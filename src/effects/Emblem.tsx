import { emblemGrid } from '../lib/emblem'

/** Emblema gerado (arte original, não é a logo oficial do projeto). */
export function Emblem({ name }: { name: string }) {
  const g = emblemGrid(name)
  return (
    <svg className="emblem" viewBox="0 0 70 70" aria-hidden="true" focusable="false">
      {g.flatMap((row, y) => row.map((on, x) => on && (
        <rect key={`${x}${y}`} x={10 + x * 10} y={10 + y * 10} width="8" height="8" rx="1" />
      )))}
    </svg>
  )
}
