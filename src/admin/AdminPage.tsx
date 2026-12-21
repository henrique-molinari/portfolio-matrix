import { useCallback, useEffect, useState } from 'react'
import { bundledContent, rawContent } from '../content'
import { Button } from '../sections/Button'
import { api } from './api'
import { ACHIEVEMENTS, EXPERIENCE, ListTab, ProfileTab, SKILLS, TALKS, TOPICS } from './ContentTabs'
import { Login } from './Login'
import { ProjectsTab } from './ProjectsTab'
import { VisitsTab } from './VisitsTab'
import './admin.css'

const TABS = [
  ['visitas', 'acessos'], ['perfil', 'perfil'], ['projetos', 'projetos'], ['feitos', 'feitos'], ['experiencia', 'experiência'],
  ['habilidades', 'habilidades'], ['apresentacoes', 'apresentações'], ['topicos', 'tópicos extras'],
] as const
type Tab = typeof TABS[number][0]

export default function AdminPage({ onExit }: { onExit: () => void }) {
  const [auth, setAuth] = useState<'checking' | 'out' | 'in'>('checking')
  const [tab, setTab] = useState<Tab>('visitas')
  const [docs, setDocs] = useState<Record<string, unknown>>({ ...rawContent })

  const enter = useCallback(async () => {
    try { const { docs: stored } = await api.content(); setDocs({ ...bundledContent, ...stored }); setAuth('in') } catch { setAuth('out') }
  }, [])
  useEffect(() => { // ao abrir: há sessão válida? (cookie HttpOnly, só o servidor sabe)
    let live = true
    api.content().then(({ docs: stored }) => { if (live) { setDocs({ ...bundledContent, ...stored }); setAuth('in') } }).catch(() => { if (live) setAuth('out') })
    return () => { live = false }
  }, [])

  /** Salva documentos e atualiza a cópia local com o que o servidor guardou. */
  const save = useCallback(async (patch: Record<string, unknown>) => {
    const { docs: stored } = await api.save(patch)
    setDocs({ ...bundledContent, ...stored })
  }, [])
  const logout = async () => { try { await api.logout() } finally { onExit() } }

  if (auth === 'checking') return <p className="muted">verificando…</p>
  if (auth === 'out') return <Login onDone={() => void enter()} />

  const common = { docs, save }
  return (
    <section className="admin" aria-labelledby="adm-h">
      <header className="admin-head">
        <h1 id="adm-h" className="ph1"><span className="p">&gt; </span>admin</h1>
        <div className="row-actions"><Button href="#/">ver o site</Button><Button onClick={() => void logout()}>sair</Button></div>
      </header>
      <p className="muted">As edições valem para todos os visitantes assim que você salva. “Voltar ao padrão” descarta as edições da aba.</p>
      <div className="tabs" role="tablist" aria-label="Seções do admin">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`btn sm${tab === id ? ' solid' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div role="tabpanel" key={tab}>
        {tab === 'visitas' && <VisitsTab />}
        {tab === 'perfil' && <ProfileTab {...common} />}
        {tab === 'projetos' && <ProjectsTab {...common} />}
        {tab === 'feitos' && <ListTab {...common} docKey="achievements" fields={ACHIEVEMENTS} titleOf={(r) => String(r.titulo ?? '')} addLabel="adicionar feito" intro="Feitos" />}
        {tab === 'experiencia' && <ListTab {...common} docKey="experience" fields={EXPERIENCE} titleOf={(r) => [r.cargo, r.empresa].filter(Boolean).join(' · ')} addLabel="adicionar experiência" intro="Experiência" />}
        {tab === 'habilidades' && <ListTab {...common} docKey="skills" fields={SKILLS} titleOf={(r) => String(r.categoria || 'Lista de habilidades')} addLabel="adicionar grupo" intro="Habilidades" />}
        {tab === 'apresentacoes' && <ListTab {...common} docKey="talks" fields={TALKS} titleOf={(r) => String(r.titulo ?? '')} addLabel="adicionar apresentação" intro="Apresentações" />}
        {tab === 'topicos' && <ListTab {...common} docKey="topics" fields={TOPICS} titleOf={(r) => String(r.titulo ?? '')} addLabel="adicionar tópico" intro="Tópicos extras (novas seções do site)" />}
      </div>
    </section>
  )
}
