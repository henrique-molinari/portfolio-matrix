import { useState } from 'react'
import { niceMax } from './period'

export interface Series { name: string; color: string }
export interface Point { key: string; short: string; long: string; values: number[] }

/** Colunas com eixo, grade discreta, dica ao passar o mouse, tocar ou focar, e a mesma informação em tabela. */
export function Columns({ points, series, label }: { points: Point[]; series: Series[]; label: string }) {
  const [on, setOn] = useState<number | null>(null)
  const top = niceMax(Math.max(0, ...points.flatMap((p) => p.values)))
  const every = Math.ceil(points.length / 7) // rótulos do eixo sem se atropelar
  const tip = on === null ? null : points[on]
  const at = on === null ? 0 : ((on + .5) / points.length) * 100
  return (
    <figure className="chart">
      {series.length > 1 && <figcaption className="legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</figcaption>}
      <div className="plot" onPointerLeave={() => setOn(null)}>
        <div className="gridlines" aria-hidden="true">{[1, .5, 0].map((f) => <span key={f} style={{ bottom: `${f * 100}%` }}><b>{Math.round(top * f)}</b></span>)}</div>
        <div className="cols" role="group" aria-label={label}>
          {points.map((p, i) => (
            <button type="button" key={p.key} className={on === i ? 'on' : ''} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}
              aria-label={`${p.long}: ${series.map((s, k) => `${p.values[k]} ${s.name}`).join(', ')}`}>
              {p.values.map((v, k) => <i key={k} style={{ height: `${(v / top) * 100}%`, background: series[k].color, minHeight: v ? 2 : 0 }} />)}
            </button>
          ))}
        </div>
        {tip && (
          <div className="tip" role="status" style={{ left: `${at}%`, transform: `translateX(-${at}%)` }}>
            <strong>{tip.long}</strong>
            {series.map((s, k) => <span key={s.name}><i style={{ background: s.color }} />{tip.values[k]} {s.name}</span>)}
          </div>
        )}
      </div>
      <div className="axis" aria-hidden="true">{points.map((p, i) => <span key={p.key}>{i % every === 0 ? p.short : ''}</span>)}</div>
      <details>
        <summary>ver em tabela</summary>
        <div className="tablewrap tall">
          <table>
            <thead><tr><th>quando</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
            <tbody>{points.map((p) => <tr key={p.key}><td>{p.long}</td>{p.values.map((v, k) => <td key={k}>{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

/** Barras horizontais de um ranking; clicar num item filtra o painel por ele. */
export function Ranking({ title, rows, total, onPick }: { title: string; rows: { nome: string; acessos: number }[]; total: number; onPick: (nome: string) => void }) {
  const top = Math.max(1, ...rows.map((r) => r.acessos))
  return (
    <div className="rank">
      <h4>{title}</h4>
      {rows.length === 0 ? <p className="muted">Sem dados.</p> : (
        <ul>
          {rows.map((r) => (
            <li key={r.nome}>
              <button type="button" onClick={() => onPick(r.nome)} title={`filtrar por ${r.nome}`}>
                <span className="name">{r.nome}</span>
                <span>{r.acessos} <small>{Math.round((r.acessos / Math.max(1, total)) * 100)}%</small></span>
                <span className="track" aria-hidden="true"><i style={{ width: `${(r.acessos / top) * 100}%` }} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
