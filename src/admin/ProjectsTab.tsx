import { useMemo, useState } from 'react'
import { rawContent } from '../content'
import { Button } from '../sections/Button'
import { AreaField, Card, LinesField, SaveBar, TextField, a, s, type Rec } from './forms'
import type { TabProps } from './ContentTabs'

interface Repo { name: string; description: string; html_url: string; homepage: string | null; language: string | null; manual?: boolean }
interface Overrides { somente: string[]; destaques: string[]; ocultar: string[]; ajustes: Record<string, Rec> }

const toOverrides = (v: unknown): Overrides => {
  const o = (v ?? {}) as Rec
  return { somente: a(o.somente), destaques: a(o.destaques), ocultar: a(o.ocultar), ajustes: (o.ajustes ?? {}) as Record<string, Rec> }
}
const slug = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function ProjectsTab({ docs, save }: TabProps) {
  const snapshot = useMemo(() => (rawContent.snapshot as { repos?: Repo[] } | null)?.repos ?? [], [])
  const [extra, setExtra] = useState<Repo[]>(() => (Array.isArray(docs.extraRepos) ? (docs.extraRepos as Repo[]) : []))
  const [ov, setOv] = useState<Overrides>(() => toOverrides(docs.overrides))
  const [details, setDetails] = useState<Record<string, Rec>>(() => ({ ...((docs.details ?? {}) as Record<string, Rec>) }))
  const repos: Repo[] = useMemo(() => [...snapshot, ...extra.map((r) => ({ ...r, manual: true }))], [snapshot, extra])
  const [sel, setSel] = useState(repos[0]?.name ?? '')
  const [neu, setNeu] = useState({ titulo: '', descricao: '', repo: '', site: '' })

  const visible = (n: string) => !ov.ocultar.includes(n) && (ov.somente.length === 0 || ov.somente.includes(n))
  const setVisible = (n: string, on: boolean) => setOv((o) => {
    const ocultar = o.ocultar.filter((x) => x !== n), somente = o.somente.filter((x) => x !== n)
    if (on) return { ...o, ocultar, somente: o.somente.length ? [...somente, n] : somente }
    return o.somente.length ? { ...o, ocultar, somente } : { ...o, ocultar: [...ocultar, n] }
  })
  const adj = (n: string) => ov.ajustes[n] ?? {}
  const setAdj = (n: string, k: string, v: string) => setOv((o) => ({ ...o, ajustes: { ...o.ajustes, [n]: { ...o.ajustes[n], [k]: v } } }))
  const det = (n: string) => details[n] ?? {}
  const setDet = (n: string, k: string, v: unknown) => setDetails((d) => ({ ...d, [n]: { ...d[n], [k]: v } }))

  const add = () => {
    const name = slug(neu.titulo)
    if (!name || repos.some((r) => r.name === name)) { window.alert('Dê um título único ao projeto.'); return }
    setExtra((x) => [...x, { name, description: neu.descricao, html_url: neu.repo, homepage: neu.site || null, language: null }])
    setOv((o) => ({ ...o, somente: o.somente.length ? [...o.somente, name] : o.somente, ajustes: { ...o.ajustes, [name]: { titulo: neu.titulo, descricao: neu.descricao, site: neu.site } } }))
    setSel(name); setNeu({ titulo: '', descricao: '', repo: '', site: '' })
  }
  const remove = (n: string) => {
    if (!window.confirm('Remover este projeto manual?')) return
    setExtra((x) => x.filter((r) => r.name !== n))
    setOv((o) => ({ ...o, somente: o.somente.filter((x) => x !== n), ocultar: o.ocultar.filter((x) => x !== n) }))
    setSel(snapshot[0]?.name ?? '')
  }
  const cur = repos.find((r) => r.name === sel)

  return (
    <>
      <Card title="Editar projeto">
        <div className="field"><label htmlFor="pj-sel">Projeto</label>
          <select id="pj-sel" value={sel} onChange={(e) => setSel(e.target.value)}>
            {repos.map((r) => <option key={r.name} value={r.name}>{adj(r.name).titulo as string || r.name}{visible(r.name) ? '' : ' (oculto)'}</option>)}
          </select></div>
        {cur && (
          <div className="stack">
            <label className="check"><input type="checkbox" checked={visible(cur.name)} onChange={(e) => setVisible(cur.name, e.target.checked)} /> aparece no site</label>
            <TextField label="Título" value={s(adj(cur.name).titulo)} onChange={(v) => setAdj(cur.name, 'titulo', v)} hint={`Vazio usa o nome do repositório (${cur.name}).`} />
            <TextField label="Descrição curta" value={s(adj(cur.name).descricao)} onChange={(v) => setAdj(cur.name, 'descricao', v)} hint="Vazio usa a descrição do GitHub." />
            <TextField label="Site da aplicação (https://…)" type="url" value={s(adj(cur.name).site)} onChange={(v) => setAdj(cur.name, 'site', v)} />
            <TextField label="Logo (arquivo em public/)" value={s(adj(cur.name).imagem)} onChange={(v) => setAdj(cur.name, 'imagem', v)} hint="Ex.: projects/meu-projeto.png" />
            <AreaField label="Resumo" rows={5} value={s(det(cur.name).resumo)} onChange={(v) => setDet(cur.name, 'resumo', v)} />
            <TextField label="Status (opcional)" value={s(det(cur.name).status)} onChange={(v) => setDet(cur.name, 'status', v)} />
            <LinesField label="O que foi criado" rows={5} value={a(det(cur.name).criei)} onChange={(v) => setDet(cur.name, 'criei', v)} />
            <LinesField label="Conquistas e entregas" value={a(det(cur.name).conquistas)} onChange={(v) => setDet(cur.name, 'conquistas', v)} />
            <LinesField label="Tecnologias" value={a(det(cur.name).tecnologias)} onChange={(v) => setDet(cur.name, 'tecnologias', v)} hint="Um por linha. Nomes conhecidos ganham o logo." />
            <TextField label="Nota (opcional)" value={s(det(cur.name).nota)} onChange={(v) => setDet(cur.name, 'nota', v)} />
            {cur.manual && <div><Button onClick={() => remove(cur.name)}>remover este projeto</Button></div>}
          </div>
        )}
        <SaveBar onSave={() => save({ overrides: ov, details, extraRepos: extra })} />
      </Card>
      <Card title="Adicionar projeto">
        <p className="muted">Para projetos que não estão no GitHub ou que você quer cadastrar à mão. Depois de adicionar, edite os detalhes acima e salve.</p>
        <TextField label="Título" value={neu.titulo} onChange={(v) => setNeu({ ...neu, titulo: v })} />
        <TextField label="Descrição curta" value={neu.descricao} onChange={(v) => setNeu({ ...neu, descricao: v })} />
        <TextField label="Repositório (https://github.com/…)" type="url" value={neu.repo} onChange={(v) => setNeu({ ...neu, repo: v })} />
        <TextField label="Site da aplicação (https://…)" type="url" value={neu.site} onChange={(v) => setNeu({ ...neu, site: v })} />
        <div><Button onClick={add} disabled={!neu.titulo.trim()}>adicionar à lista</Button></div>
      </Card>
    </>
  )
}
