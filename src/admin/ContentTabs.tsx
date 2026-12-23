import { useState } from 'react'
import { bundledContent } from '../content'
import { AreaField, Card, ListEditor, SaveBar, TextField, s, type FieldDef, type Rec } from './forms'

export interface TabProps { docs: Record<string, unknown>; save: (patch: Record<string, unknown>) => Promise<void> }

/** Aba de uma lista simples (experiência, feitos, apresentações, tópicos, habilidades). */
export function ListTab({ docKey, docs, save, fields, titleOf, addLabel, intro }: TabProps & { docKey: string; fields: FieldDef[]; titleOf: (r: Rec) => string; addLabel: string; intro: string }) {
  const [items, setItems] = useState<Rec[]>(() => (Array.isArray(docs[docKey]) ? (docs[docKey] as Rec[]) : []))
  return (
    <Card title={intro}>
      <ListEditor items={items} onChange={setItems} fields={fields} titleOf={titleOf} addLabel={addLabel} />
      <SaveBar onSave={() => save({ [docKey]: items })}
        onReset={async () => { await save({ [docKey]: null }); setItems((bundledContent as Rec)[docKey] as Rec[] ?? []) }} />
    </Card>
  )
}

export const EXPERIENCE: FieldDef[] = [
  { key: 'cargo', label: 'Cargo', kind: 'text' }, { key: 'empresa', label: 'Empresa', kind: 'text' },
  { key: 'logo', label: 'Logo da empresa (arquivo em public/)', kind: 'text', hint: 'Ex.: empresas/continental.svg. Sem logo, aparece a inicial da empresa.' },
  { key: 'periodo', label: 'Período (texto livre)', kind: 'text', hint: 'Ex.: Atual, ou 2023 – 2025. Deixe vazio se não quiser mostrar datas.' },
  { key: 'local', label: 'Local', kind: 'text' },
  { key: 'resumo', label: 'Resumo (aparece no cartão)', kind: 'area', rows: 3, hint: 'Duas ou três frases. Sem resumo, o cartão mostra a primeira frase da descrição.' },
  { key: 'descricao', label: 'Descrição completa', kind: 'area', rows: 8 },
]
export const ACHIEVEMENTS: FieldDef[] = [
  { key: 'titulo', label: 'Título', kind: 'text' }, { key: 'data', label: 'Data / época', kind: 'text' },
  { key: 'descricao', label: 'Descrição', kind: 'area', rows: 6 }, { key: 'link', label: 'Link (https://…)', kind: 'url' },
  { key: 'tecnologias', label: 'Tecnologias', kind: 'lines', hint: 'Um por linha. Nomes conhecidos (Java, React, AWS…) ganham o logo.' },
]
export const TALKS: FieldDef[] = [
  { key: 'titulo', label: 'Título', kind: 'text' }, { key: 'evento', label: 'Evento', kind: 'text' }, { key: 'data', label: 'Data', kind: 'text' },
  { key: 'link', label: 'Link (https://…)', kind: 'url' }, { key: 'descricao', label: 'Descrição', kind: 'area' },
]
export const TOPICS: FieldDef[] = [
  { key: 'titulo', label: 'Título do tópico', kind: 'text', hint: 'Vira uma seção nova do site, antes do contato.' },
  { key: 'texto', label: 'Texto', kind: 'area', rows: 6, hint: 'Separe parágrafos com uma linha em branco.' },
  { key: 'itens', label: 'Lista (opcional)', kind: 'lines' },
]
export const SKILLS: FieldDef[] = [
  { key: 'categoria', label: 'Categoria (opcional)', kind: 'text', hint: 'Deixe vazio para mostrar tudo numa lista só, sem título.' },
  { key: 'itens', label: 'Habilidades', kind: 'lines', hint: 'Um por linha. Nomes conhecidos ganham o logo da tecnologia.' },
]

export function ProfileTab({ docs, save }: TabProps) {
  const p = (docs.profile ?? {}) as Rec
  const l = (p.links ?? {}) as Rec
  const [v, setV] = useState({ nome: s(p.nome), headline: s(p.headline), localizacao: s(p.localizacao), foto: s(p.foto), fotoMatrix: s(p.fotoMatrix), sobre: s(p.sobre), github: s(l.github), linkedin: s(l.linkedin), email: s(l.email), whatsapp: s(l.whatsapp), site: s(l.site) })
  const up = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }))
  const build = () => ({ nome: v.nome, headline: v.headline, localizacao: v.localizacao, foto: v.foto, fotoMatrix: v.fotoMatrix, sobre: v.sobre, links: { github: v.github, linkedin: v.linkedin, email: v.email, whatsapp: v.whatsapp, site: v.site } })
  return (
    <Card title="Perfil e texto “sobre”">
      <TextField label="Nome" value={v.nome} onChange={up('nome')} />
      <TextField label="Título (aparece abaixo do nome)" value={v.headline} onChange={up('headline')} />
      <TextField label="Localização" value={v.localizacao} onChange={up('localizacao')} />
      <TextField label="Foto (arquivo em public/)" value={v.foto} onChange={up('foto')} hint="Ex.: henrique-perfil.jpg" />
      <TextField label="Foto do modo Matrix (arquivo em public/)" value={v.fotoMatrix} onChange={up('fotoMatrix')} hint="Ex.: henrique-matrix.jpg" />
      <AreaField label="Sobre" rows={12} value={v.sobre} onChange={up('sobre')} hint="Separe parágrafos com uma linha em branco." />
      <TextField label="GitHub" type="url" value={v.github} onChange={up('github')} />
      <TextField label="LinkedIn" type="url" value={v.linkedin} onChange={up('linkedin')} />
      <TextField label="E-mail público (opcional)" value={v.email} onChange={up('email')} />
      <TextField label="WhatsApp (link https://wa.me/…)" value={v.whatsapp} onChange={up('whatsapp')} />
      <TextField label="Endereço do site" type="url" value={v.site} onChange={up('site')} />
      <SaveBar onSave={() => save({ profile: build() })} />
    </Card>
  )
}

