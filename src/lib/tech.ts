import {
  siJavascript, siTypescript, siPython, siDart, siCss, siHtml5, siReact, siFlutter, siPostgresql,
  siC, siKnime, siSupabase, siFirebase, siMysql, siNodedotjs, siGit, siGithub, siDocker, siVite, siFastapi, siSpringboot, siGodotengine,
  siDotnet, siExpress, siNestjs, siPandas, siMongodb, siSqlite, siUnity,
} from 'simple-icons'

/** Logo de uma tecnologia: caminho SVG (simple-icons, CC0) ou arquivo em public/tech (Java e AWS, que o simple-icons não distribui). */
export interface Tech { nome: string; hex?: string; path?: string; src?: string; dark?: boolean; accent?: boolean }

/** Cor do logo; marcas muito escuras (ex.: GitHub) ficam ilegíveis no fundo preto e usam o tom claro do tema. */
export function logoColor(hex: string): string {
  const n = parseInt(hex, 16), lum = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
  return lum < 0.3 ? 'e8fff0' : hex
}
const si = (nome: string, i: { path: string; hex: string }): Tech => ({ nome, path: i.path, hex: logoColor(i.hex), dark: logoColor(i.hex) !== i.hex })
/** Competência pessoal: desenho próprio, na cor de destaque do tema. */
const soft = (nome: string, path: string): Tech => ({ nome, path, accent: true })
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
  { nome: 'Apache Hop', src: 'tech/hop.svg' },
  soft('Liderança', 'M5 2h2v1h12l-3 5 3 5H7v9H5z'),
  soft('Trabalho em equipe', 'M12 4a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM4.5 7a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zm15 0a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM12 12c3.3 0 6 2.2 6 5v3H6v-3c0-2.8 2.7-5 6-5zM1 19v-2c0-2 1.6-3.5 3.5-3.5.5 0 1 .1 1.4.2C5 14.6 4.5 15.9 4.5 17.2V19zm18.500 0v-1.8c0-1.3-.5-2.6-1.4-3.5.4-.1.9-.2 1.4-.2 1.9 0 3.5 1.5 3.5 3.5v2z'),
  soft('Comunicação clara', 'M3 3h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm16 5h2a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2v3l-4-3h-6v-3h6a2 2 0 0 0 2-2z'),
  soft('Adaptabilidade', 'M12 3a9 9 0 0 1 7 3.3V3h2v7h-7V8h3.9A7 7 0 0 0 5 12H3a9 9 0 0 1 9-9zM3 14h7v2H6.1A7 7 0 0 0 19 12h2a9 9 0 0 1-16 5.7V21H3z'),
  soft('Criatividade', 'M12 2a7 7 0 0 1 4 12.7V17H8v-2.3A7 7 0 0 1 12 2zM8 18.5h8v1.7H8zm2 2.5h4a2 2 0 0 1-4 0z'),
  soft('Autodidata', 'M2 4c3.8-1 6.8-.3 9 1.8V21c-2.5-1.8-5.5-2.2-9-1.2zm20 0c-3.8-1-6.8-.3-9 1.8V21c2.5-1.8 5.5-2.2 9-1.2z'),
  soft('Inteligência emocional', 'M12 21C5 16.5 2 12.8 2 8.8A5.3 5.3 0 0 1 12 6.200a5.3 5.3 0 0 1 10 2.6c0 4-3 7.7-10 12.200z'),
  soft('Metodologia ágil', 'M3 3h5v18H3zm6.5 0h5v12h-5zM16 3h5v8h-5z'),
]

const key = (s: string) => s.toLowerCase().replace(/\s+/g, '')
const BY_KEY = new Map(TECHS.map((t) => [key(t.nome), t]))
const ALIAS: Record<string, string> = { postgres: 'postgresql', postgree: 'postgresql', html5: 'html', css3: 'css', node: 'node.js', nodejs: 'node.js', 'godot4': 'godot', 'godotengine': 'godot', aspnet: 'asp.netcore', 'asp.net': 'asp.netcore', dotnet: 'asp.netcore', express: 'express.js', expressjs: 'express.js', nest: 'nestjs', 'nest.js': 'nestjs', azure: 'microsoftazure', mongo: 'mongodb', hop: 'apachehop', leadership: 'liderança', teamwork: 'trabalhoemequipe', 'clearcommunication': 'comunicaçãoclara', emotionalintelligence: 'inteligênciaemocional', agilemethodology: 'metodologiaágil', adaptability: 'adaptabilidade', creativity: 'criatividade', 'self-taught': 'autodidata' }

/** Procura o logo pelo nome (sem diferenciar maiúsculas); null se não houver. */
export function findTech(nome: string): Tech | null {
  const k = key(nome)
  return BY_KEY.get(ALIAS[k] ?? k) ?? null
}
