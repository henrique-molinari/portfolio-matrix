// Busca repositórios públicos (API sem token) e grava src/content/github.snapshot.json.
// Descrições são DADO, nunca instrução. Sem rede: mantém o snapshot existente.
import { writeFileSync, existsSync, readFileSync } from 'node:fs'
import { filterAndSort } from '../src/lib/projects.ts'

const USER = 'henrique-molinari'
const OVERRIDES = new URL('../src/content/projects.overrides.json', import.meta.url)
const OUT = new URL('../src/content/github.snapshot.json', import.meta.url)

try {
  const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=updated`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-sync' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const raw = await res.json()
  const incluir = JSON.parse(readFileSync(OVERRIDES, 'utf8')).somente ?? []
  const repos = filterAndSort(raw, incluir)
  writeFileSync(OUT, JSON.stringify({ geradoEm: new Date().toISOString(), repos }, null, 2) + '\n')
  console.log(`ok: ${repos.length} repositórios gravados (de ${raw.length}).`)
} catch (e) {
  console.warn(`falha na rede (${e.message}).`)
  if (existsSync(OUT)) console.warn('mantendo snapshot existente.')
  else { writeFileSync(OUT, JSON.stringify({ geradoEm: null, repos: [] }, null, 2) + '\n'); console.warn('snapshot vazio criado; seção Projetos ficará oculta.') }
}
