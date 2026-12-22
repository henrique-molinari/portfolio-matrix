import {
  siJavascript, siTypescript, siPython, siDart, siCss, siHtml5, siReact, siFlutter, siPostgresql,
  siC, siKnime, siSupabase, siFirebase, siMysql, siNodedotjs, siGit, siGithub, siDocker, siVite, siFastapi, siSpringboot, siGodotengine,
} from 'simple-icons'

/** Logo de uma tecnologia: caminho SVG (simple-icons, CC0) ou arquivo em public/tech (Java e AWS, que o simple-icons não distribui). */
export interface Tech { nome: string; hex?: string; path?: string; src?: string; dark?: boolean }

/** Cor do logo; marcas muito escuras (ex.: GitHub) ficam ilegíveis no fundo preto e usam o tom claro do tema. */
export function logoColor(hex: string): string {
  const n = parseInt(hex, 16), lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
  return lum < 0.3 ? 'e8fff0' : hex
}
const si = (nome: string, i: { path: string; hex: string }): Tech => ({ nome, path: i.path, hex: logoColor(i.hex), dark: logoColor(i.hex) !== i.hex })
const TECHS: Tech[] = [
  { nome: 'Java', src: 'tech/java.svg' },
  si('JavaScript', siJavascript), si('TypeScript', siTypescript), si('Python', siPython), si('Dart', siDart),
  si('CSS', siCss), si('HTML', siHtml5), si('React', siReact), si('Flutter', siFlutter),
  si('PostgreSQL', siPostgresql), si('Supabase', siSupabase), si('Firebase', siFirebase), si('MySQL', siMysql),
  { nome: 'AWS', src: 'tech/aws.svg' },
  // Ícones próprios e genéricos: o simple-icons não distribui o logotipo do Power BI e não há um oficial para IoT.
  { nome: 'IoT', src: 'tech/iot.svg' }, { nome: 'Power BI', src: 'tech/powerbi.svg' },
  si('C', siC), si('KNIME', siKnime),
  si('Git', siGit), si('GitHub', siGithub), si('Node.js', siNodedotjs), si('Docker', siDocker), si('Vite', siVite), si('FastAPI', siFastapi),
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
