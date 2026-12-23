import { useEffect, useState } from 'react'
import { Button } from '../sections/Button'
import { api, FILTER_KEYS, type Filters, type Stats } from './api'
import { Columns, Ranking } from './charts'
import { Card } from './forms'
import { MODES, delta, periodLabel, pointLabel, range, shift, todayIn, type Mode } from './period'

type Key = typeof FILTER_KEYS[number]
const fmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })
const NAMES: Record<Key, string> = { ip: 'IP', pais: 'País', pagina: 'Página', origem: 'Origem', navegador: 'Navegador', sistema: 'Sistema', aparelho: 'Aparelho' }
const ACESSOS = { name: 'acessos', color: '#12a53a' }
const UNICOS = { name: 'visitantes únicos', color: '#3987e5' }

export function VisitsTab() {
  const [mode, setMode] = useState<Mode>('mes')
  const [day, setDay] = useState(() => todayIn())
  const [custom, setCustom] = useState(() => ({ de: todayIn(Date.now() - 29 * 86400000), ate: todayIn() }))
  const [filters, setFilters] = useState<Filters>({})
  const [ipText, setIpText] = useState('')
  const [st, setSt] = useState<Stats | null>(null)
  const [err, setErr] = useState('')
  const [tick, setTick] = useState(0)

  const span = mode === 'tudo' ? {} : mode === 'datas' ? custom : range(mode, day)
  const query = new URLSearchParams({ ...span, ...filters }).toString()
  useEffect(() => {
    let live = true // uma resposta atrasada não pode sobrescrever o filtro novo
    api.stats(query).then((s) => { if (live) { setSt(s); setErr('') } }).catch((e: Error) => { if (live) setErr(e.message) })
    return () => { live = false }
  }, [query, tick])

  const pick = (key: Key, value: string) => setFilters((f) => ({ ...f, [key]: value }))
  const drop = (key: Key) => setFilters((f) => { const next = { ...f }; delete next[key]; return next })
  const clear = async () => { if (window.confirm('Apagar todo o histórico de acessos? Não dá para desfazer.')) { await api.clearVisits(); setTick((n) => n + 1) } }
  const step = mode === 'tudo' || mode === 'datas' ? null : mode
  const active = FILTER_KEYS.filter((k) => filters[k])

  return (
    <>
      <Card title="Acessos">
        <div className="filters">
          <div className="seg" role="group" aria-label="Período">
            {MODES.map(([id, label]) => <button key={id} type="button" className={`btn sm${mode === id ? ' solid' : ''}`} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
          </div>
          <div className="when">
            {step && <button type="button" className="btn sm" onClick={() => setDay(shift(step, day, -1))} aria-label="período anterior">‹</button>}
            <strong aria-live="polite">{st ? periodLabel(mode, st.periodo.de, st.periodo.ate) : '…'}</strong>
            {step && <button type="button" className="btn sm" onClick={() => setDay(shift(step, day, 1))} disabled={range(step, day).ate >= todayIn()} aria-label="próximo período">›</button>}
            {step && <label>ir para <input type="date" value={day} max={todayIn()} onChange={(e) => { if (e.target.value) setDay(e.target.value) }} /></label>}
            {mode === 'datas' && (['de', 'ate'] as const).map((k) => (
              <label key={k}>{k === 'de' ? 'de' : 'até'} <input type="date" value={custom[k]} max={todayIn()} onChange={(e) => { if (e.target.value) setCustom({ ...custom, [k]: e.target.value }) }} /></label>
            ))}
          </div>
          <form className="when" onSubmit={(e) => { e.preventDefault(); const v = ipText.trim(); if (v) { pick('ip', v); setIpText('') } }}>
            <label>IP <input type="search" value={ipText} list="ips" onChange={(e) => setIpText(e.target.value)} /></label>
            <datalist id="ips">{st?.ips.map((i) => <option key={i.ip} value={i.ip} />)}</datalist>
            <button type="submit" className="btn sm">filtrar</button>
          </form>
          {active.length > 0 && (
            <div className="chips">
              {active.map((k) => <button key={k} type="button" className="btn sm" onClick={() => drop(k)} aria-label={`remover filtro ${NAMES[k]} ${filters[k]}`}>{NAMES[k]}: {filters[k]} ✕</button>)}
              <button type="button" className="btn sm" onClick={() => setFilters({})}>limpar filtros</button>
            </div>
          )}
        </div>
        {err && <p role="alert" className="err">{err}</p>}
        {!st ? <p className="muted">carregando…</p> : (
          <>
            <dl className="kpis">
              {([['acessos', 'acessos'], ['visitantes únicos', 'unicos'], ['IPs diferentes', 'ips']] as const).map(([label, k]) => (
                <div key={k}><dt>{label}</dt><dd>{st.total[k]}</dd><small>{mode === 'tudo' ? `desde ${periodLabel('dia', st.primeiro, st.primeiro)}` : delta(st.total[k], st.anterior[k])}</small></div>
              ))}
            </dl>
            <Columns label={`Acessos por ${st.bucket === 'mes' ? 'mês' : st.bucket}`} series={[ACESSOS, UNICOS]}
              points={st.serie.map((p) => ({ key: p.chave, ...pointLabel(st.bucket, p.chave), values: [p.acessos, p.unicos] }))} />
          </>
        )}
        <p className="muted">Horários de Brasília. Robôs e o seu acesso logado não contam. O IP é apagado após 180 dias (a contagem fica por até 3 anos, sem identificar ninguém). O endereço MAC não chega a um site.</p>
        <div className="row-actions"><Button onClick={() => setTick((n) => n + 1)}>atualizar</Button><Button onClick={() => void clear()}>apagar histórico</Button></div>
      </Card>

      {st && (
        <>
          <Card title="Horários com mais acessos">
            <Columns label="Acessos por hora do dia" series={[ACESSOS]}
              points={st.horas.map((n, h) => { const key = String(h).padStart(2, '0'); return { key, ...pointLabel('hora', key), values: [n] } })} />
          </Card>
          <Card title="De onde e com o quê">
            <p className="muted">Clique num item para filtrar o painel por ele.</p>
            <div className="ranks">
              {FILTER_KEYS.map((k) => k !== 'ip' && <Ranking key={k} title={NAMES[k]} rows={st.grupos[k]} total={st.total.acessos} onPick={(v) => pick(k, v)} />)}
            </div>
          </Card>
          <Card title="Por IP">
            {st.ips.length === 0 ? <p className="muted">Nenhum IP neste período.</p> : (
              <div className="tablewrap tall">
                <table>
                  <thead><tr><th>IP</th><th>acessos</th><th>país</th><th>aparelho</th><th>último acesso</th></tr></thead>
                  <tbody>{st.ips.map((i) => (
                    <tr key={i.ip}><td><button type="button" className="link" onClick={() => pick('ip', i.ip)}>{i.ip}</button></td><td>{i.acessos}</td><td>{i.pais || '—'}</td><td>{i.aparelho}</td><td>{fmt.format(new Date(i.ultimo))}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </Card>
          <Card title="Últimos acessos do período">
            {st.recentes.length === 0 ? <p className="muted">Nenhum acesso neste período.</p> : (
              <div className="tablewrap tall">
                <table>
                  <thead><tr><th>quando</th><th>IP</th><th>país</th><th>aparelho</th><th>origem</th><th>página</th></tr></thead>
                  <tbody>{st.recentes.map((r, i) => (
                    <tr key={i}><td>{fmt.format(new Date(r.quando))}</td><td>{r.ip || '—'}</td><td>{r.pais || '—'}</td><td>{r.browser} · {r.os}{r.mobile ? ' · celular' : ''}</td><td>{r.origem || 'direto'}</td><td>{r.pagina}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  )
}
