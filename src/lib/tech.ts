import {
  siJavascript, siTypescript, siPython, siDart, siCss, siHtml5, siReact, siFlutter, siPostgresql,
  siSupabase, siFirebase, siMysql, siNodedotjs, siDocker, siVite, siFastapi, siSpringboot, siGodotengine,
} from 'simple-icons'

/** Logo de uma tecnologia: caminho SVG (simple-icons, CC0) ou arquivo em public/tech (Java e AWS, que o simple-icons não distribui). */
export interface Tech { nome: string; hex?: string; path?: string; src?: string }

const si = (nome: string, i: { path: string; hex: string }): Tech => ({ nome, path: i.path, hex: i.hex })
const TECHS: Tech[] = [
  { nome: 'Java', src: 'tech/java.svg' },
  si('JavaScript', siJavascript), si('TypeScript', siTypescript), si('Python', siPython), si('Dart', siDart),
  si('CSS', siCss), si('HTML', siHtml5), si('React', siReact), si('Flutter', siFlutter),
  si('PostgreSQL', siPostgresql), si('Supabase', siSupabase), si('Firebase', siFirebase), si('MySQL', siMysql),
  { nome: 'AWS', src: 'tech/aws.svg' },
  si('Node.js', siNodedotjs), si('Docker', siDocker), si('Vite', siVite), si('FastAPI', siFastapi),
  si('Spring Boot', siSpringboot), si('Godot', siGodotengine),
]

const key = (s: string) => s.toLowerCase().replace(/\s+/g, '')
const BY_KEY = new Map(TECHS.map((t) => [key(t.nome), t]))
const ALIAS: Record<string, string> = { postgres: 'postgresql', postgree: 'postgresql', html5: 'html', css3: 'css', node: 'node.js', nodejs: 'node.js', 'godot4': 'godot', 'godotengine': 'godot' }

/** Procura o logo pelo nome (sem diferenciar maiúsculas); null se não houver. */
export function findTech(nome: string): Tech | null {
  const k = key(nome)
  return BY_KEY.get(ALIAS[k] ?? k) ?? null
}
