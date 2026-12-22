import {
  siJavascript, siTypescript, siPython, siDart, siCss, siHtml5, siReact, siFlutter, siPostgresql,
  siC, siKnime, siSupabase, siFirebase, siMysql, siNodedotjs, siGit, siGithub, siDocker, siVite, siFastapi, siSpringboot, siGodotengine,
  siDotnet, siExpress, siNestjs, siPandas, siMongodb, siSqlite, siUnity,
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
  si('ASP.NET Core', siDotnet), si('Express.js', siExpress), si('NestJS', siNestjs), si('Pandas', siPandas),
  si('MongoDB', siMongodb), si('SQLite', siSqlite), si('Unity', siUnity),
  // Sem logo oficial no simple-icons: ícones genéricos próprios (não são os logotipos das marcas).
  { nome: 'Microsoft Azure', src: 'tech/azure.svg' }, { nome: 'Terminal', src: 'tech/terminal.svg' },
  { nome: 'PowerShell', src: 'tech/powershell.svg' }, { nome: 'Apache Hop', src: 'tech/hop.svg' },
]

const key = (s: string) => s.toLowerCase().replace(/\s+/g, '')
const BY_KEY = new Map(TECHS.map((t) => [key(t.nome), t]))
const ALIAS: Record<string, string> = { postgres: 'postgresql', postgree: 'postgresql', html5: 'html', css3: 'css', node: 'node.js', nodejs: 'node.js', 'godot4': 'godot', 'godotengine': 'godot', aspnet: 'asp.netcore', 'asp.net': 'asp.netcore', dotnet: 'asp.netcore', express: 'express.js', expressjs: 'express.js', nest: 'nestjs', 'nest.js': 'nestjs', azure: 'microsoftazure', mongo: 'mongodb', hop: 'apachehop' }

/** Procura o logo pelo nome (sem diferenciar maiúsculas); null se não houver. */
export function findTech(nome: string): Tech | null {
  const k = key(nome)
  return BY_KEY.get(ALIAS[k] ?? k) ?? null
}
