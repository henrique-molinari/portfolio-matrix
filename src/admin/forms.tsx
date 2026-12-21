import { useId, useState, type ReactNode } from 'react'
import { Button } from '../sections/Button'

export type Rec = Record<string, unknown>
export const s = (v: unknown) => (typeof v === 'string' ? v : '')
export const a = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : '')) : [])

interface FieldProps { label: string; hint?: string }
export function TextField({ label, hint, value, onChange, type = 'text' }: FieldProps & { value: string; onChange: (v: string) => void; type?: string }) {
  const id = useId()
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
      {hint && <small>{hint}</small>}</div>
  )
}
export function AreaField({ label, hint, value, onChange, rows = 4 }: FieldProps & { value: string; onChange: (v: string) => void; rows?: number }) {
  const id = useId()
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <small>{hint}</small>}</div>
  )
}
/** Lista de textos, um por linha. */
export function LinesField({ label, hint, value, onChange, rows = 3 }: FieldProps & { value: string[]; onChange: (v: string[]) => void; rows?: number }) {
  return <AreaField label={label} hint={hint ?? 'Um item por linha.'} rows={rows} value={value.join('\n')} onChange={(v) => onChange(v.split('\n'))} />
}

export interface FieldDef { key: string; label: string; kind: 'text' | 'url' | 'area' | 'lines'; hint?: string; rows?: number }

function Move({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void }) {
  return (
    <div className="row-actions">
      <Button size="sm" onClick={() => onMove(-1)} disabled={i === 0}>subir</Button>
      <Button size="sm" onClick={() => onMove(1)} disabled={i === n - 1}>descer</Button>
      <Button size="sm" onClick={onRemove}>remover</Button>
    </div>
  )
}

/** Editor de lista de objetos guiado por uma definição de campos: adicionar, editar, reordenar e remover. */
export function ListEditor({ items, onChange, fields, titleOf, addLabel }: { items: Rec[]; onChange: (v: Rec[]) => void; fields: FieldDef[]; titleOf: (r: Rec) => string; addLabel: string }) {
  const set = (i: number, key: string, v: unknown) => onChange(items.map((it, k) => (k === i ? { ...it, [key]: v } : it)))
  const move = (i: number, d: number) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n) }
  return (
    <div className="stack">
      {items.length === 0 && <p className="muted">Nada aqui ainda.</p>}
      {items.map((it, i) => (
        <fieldset className="item" key={i}>
          <legend>{titleOf(it) || 'Novo item'}</legend>
          {fields.map((f) => {
            const k = f.key
            if (f.kind === 'area') return <AreaField key={k} label={f.label} hint={f.hint} rows={f.rows} value={s(it[k])} onChange={(v) => set(i, k, v)} />
            if (f.kind === 'lines') return <LinesField key={k} label={f.label} hint={f.hint} rows={f.rows} value={a(it[k])} onChange={(v) => set(i, k, v)} />
            return <TextField key={k} label={f.label} hint={f.hint} type={f.kind === 'url' ? 'url' : 'text'} value={s(it[k])} onChange={(v) => set(i, k, v)} />
          })}
          <Move i={i} n={items.length} onMove={(d) => move(i, d)} onRemove={() => onChange(items.filter((_, k) => k !== i))} />
        </fieldset>
      ))}
      <div><Button onClick={() => onChange([...items, {}])}>{addLabel}</Button></div>
    </div>
  )
}

/** Barra de salvar: mostra o resultado e oferece voltar ao padrão do site. */
export function SaveBar({ onSave, onReset }: { onSave: () => Promise<void>; onReset?: () => Promise<void> }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>, done: string) => {
    setBusy(true); setMsg(null)
    try { await fn(); setMsg({ ok: true, text: done }) } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : 'falhou' }) } finally { setBusy(false) }
  }
  return (
    <div className="savebar">
      <Button variant="solid" disabled={busy} onClick={() => run(onSave, 'Salvo. Recarregue o site para ver.')}>{busy ? 'salvando…' : 'salvar'}</Button>
      {onReset && <Button disabled={busy} onClick={() => { if (window.confirm('Descartar as edições desta aba e voltar ao padrão do site?')) void run(onReset, 'Voltou ao padrão do site.') }}>voltar ao padrão</Button>}
      <span role="status" className={msg ? (msg.ok ? 'ok' : 'err') : ''}>{msg?.text}</span>
    </div>
  )
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="acard"><h3>{title}</h3>{children}</section>
}
