import { useCallback, useEffect, useState } from 'react'
import { Button } from '../sections/Button'
import { api, type Stats } from './api'
import { Card } from './forms'

const fmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })

export function VisitsTab() {
  const [st, setSt] = useState<Stats | null>(null)
  const [err, setErr] = useState('')
  const load = useCallback(() => { api.stats().then((s) => { setSt(s); setErr('') }).catch((e: Error) => setErr(e.message)) }, [])
  useEffect(() => { load() }, [load])
  if (err) return <p role="alert" className="err">{err}</p>
  if (!st) return <p className="muted">carregando…</p>
  const max = Math.max(1, ...st.porDia.map((d) => d.acessos))
  const clear = async () => { if (window.confirm('Apagar todo o histórico de acessos? Não dá para desfazer.')) { await api.clearVisits(); load() } }
  return (
    <>
      <Card title="Acessos">
        <dl className="kpis">
          {([['hoje', st.hoje], ['7 dias', st.seteDias], ['30 dias', st.trintaDias], ['total', st.total]] as const).map(([k, c]) => (
            <div key={k}><dt>{k}</dt><dd>{c.acessos}</dd><small>{c.unicos} visitante{c.unicos === 1 ? '' : 's'} único{c.unicos === 1 ? '' : 's'}</small></div>
          ))}
        </dl>
        <div className="bars" role="img" aria-label="Acessos por dia nos últimos 30 dias">
          {st.porDia.map((d) => <i key={d.dia} title={`${d.dia}: ${d.acessos}`} style={{ height: `${Math.max(3, (d.acessos / max) * 100)}%` }} />)}
        </div>
        <p className="muted">Só o IP, o aparelho e o país podem ser lidos: o endereço MAC não chega ao site (fica na rede local do visitante). Robôs e o seu próprio acesso logado não contam. Os registros são apagados sozinhos após 180 dias.</p>
        <div className="row-actions"><Button onClick={load}>atualizar</Button><Button onClick={() => void clear()}>apagar histórico</Button></div>
      </Card>
      <Card title="Páginas mais vistas">
        {st.paginas.length === 0 ? <p className="muted">Sem acessos ainda.</p> : <ul className="bullets">{st.paginas.map((p) => <li key={p.pagina}>{p.pagina} · {p.acessos}</li>)}</ul>}
      </Card>
      <Card title="Últimos acessos">
        <div className="tablewrap">
          <table>
            <thead><tr><th>quando</th><th>IP</th><th>país</th><th>aparelho</th><th>origem</th><th>página</th></tr></thead>
            <tbody>{st.recentes.map((r, i) => (
              <tr key={i}><td>{fmt.format(new Date(r.quando))}</td><td>{r.ip}</td><td>{r.pais || '—'}</td><td>{r.browser} · {r.os}{r.mobile ? ' · celular' : ''}</td><td>{r.origem || 'direto'}</td><td>{r.pagina}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
