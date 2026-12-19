# Convenções

- **Um jeito de fazer cada coisa:** links externos usam `ext` (`src/sections/shared.ts`); URLs de imagem usam `projectImage`; datas usam `formatMonthYear`; texto resumido usa `shortText`.
- **Regra fora do componente:** componentes só apresentam. Decisões (filtrar, ordenar, visibilidade, formatação) vivem em `src/lib/` como funções puras com teste.
- **Dependências:** `lib` não importa de `sections`/`effects`; `content` importa só de `lib`.
- **Componentes pequenos:** um componente por arquivo quando passar de ~60 linhas ou ter responsabilidade própria (`Panel`, `ProjectCard`, `ProjectPage`).
- **Sem `utils` genérico:** módulos por assunto (`text`, `route`, `projects`, `sections`, `emblem`, `decode`).
- **Abstração só com 2+ usos reais.** Seções de lista parecidas (feitos, experiência, apresentações) ficam separadas de propósito: campos e evolução diferentes.
- **Armazenamento do navegador:** hoje nenhum é usado; se voltar, sempre em try/catch.
- **Estilo:** TypeScript `strict`, sem `any`; ESLint limpo; sem TODO/FIXME; commits curtos em pt-BR (`feat:`, `fix:`, `docs:`, `chore:`).
- **Antes de entregar:** `npm run lint && npm run typecheck && npm test && npm run knip`.
