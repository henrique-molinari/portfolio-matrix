# Projeto: Portfólio Matrix

## Objetivo e usuários
Site de portfólio de Henrique Molinari com tema Matrix: projetos (com página própria), feitos, experiência, apresentações e habilidades. Público: recrutadores, clientes e pares.

## Estágio e restrições
- Estágio: produção estável (site público), evolução incremental.
- Equipe: 1 pessoa.
- Sem backend, sem banco, sem API própria: site 100% estático.
- Orçamentos: JS inicial ≤ 150 KB gzip (hoje ~78 KB), LCP < 2,5 s, CLS < 0,1, Lighthouse Acessibilidade ≥ 95.

## Stack
- TypeScript 6 (strict), React 19, Vite 8.
- Vitest (testes), ESLint (typescript-eslint + react-hooks), Playwright + axe-core (capturas e acessibilidade), knip (código morto).
- Hospedagem estática (nginx em contêiner); deploy e `git push` são passos manuais.

## Idioma do código e convenções
Interface e conteúdo em pt-BR; código e nomes técnicos em inglês quando idiomáticos, domínio de conteúdo em português (`projetos`, `conquistas`). Ver [convencoes.md](convencoes.md).

## Estrutura adotada
Nível mínimo de `04-estrutura-de-pastas` do kit, adaptado a um front-end estático (ver ADR-0001):

| Pasta | Papel |
|---|---|
| `src/content/` | Dados editáveis (JSON) + normalização (`loadContent`) |
| `src/lib/` | Regras puras, sem React e sem I/O (filtrar/ordenar projetos, rotas, texto, seções visíveis, emblema) |
| `src/effects/` | Efeitos visuais e acessibilidade de movimento |
| `src/sections/` | Componentes de página (apresentação) |
| `scripts/` | Automação (sincronizar GitHub, capturas, acessibilidade, auditoria) |

Dependências: `sections → effects/lib/content`, `content → lib`, `lib` não importa nada do projeto.

## Módulos
| Módulo | Responsabilidade |
|---|---|
| Conteúdo | Ler JSON, normalizar, aplicar overrides |
| Projetos | Filtrar/ordenar repositórios, vizinhos, linguagens |
| Rotas | Hash routing (`#/projeto/<repo>`) |
| Efeitos | Chuva digital, decodificação, transição, emblema |

## Decisões (ADRs)
Ver [adr/](adr/). Regras de conteúdo: [regras-de-negocio.md](regras-de-negocio.md).

## Como rodar / testar
`npm run dev | build | lint | typecheck | test | knip | auditar | sync:github | shots`

## Fora de escopo do kit (e por quê)
Banco de dados e migrations, API própria e contratos, camadas backend/DDD/repositórios, observabilidade de servidor, filas: não há servidor nem persistência. A única "fonte externa" é a API pública do GitHub, consumida em build/manual por `sync:github`, não em tempo de execução.

## Dores conhecidas
- Conteúdo pendente que só o dono pode fornecer (headline, sobre, experiência, feitos, apresentações, papel em cada projeto).
- Lighthouse e FPS ainda não medidos em dispositivo real.
