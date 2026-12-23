<div align="center">

# Portfólio Matrix

**Portfólio de Henrique Molinari, desenvolvedor backend e estudante de Ciência da Computação, com identidade visual inspirada em Matrix: chuva digital, transições em colunas de glifos e acabamento de terminal CRT.**

[**Ver o site ao vivo →**](https://henrique-molinari.guaxim.com)

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/testes-Vitest-6e9f18?logo=vitest&logoColor=white)
![Acessibilidade](https://img.shields.io/badge/axe--core-0%20viola%C3%A7%C3%B5es-00ff41)
![Bundle](https://img.shields.io/badge/JS%20inicial-~96%20KB%20gzip-00ff41)

<img src="docs/img/desktop.png" alt="Página inicial do portfólio: chuva digital ao fundo, nome, foto e botões de ação" width="820">

</div>

---

## Sumário

- [Visão geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Efeitos visuais](#efeitos-visuais)
- [Painel admin](#painel-admin)
- [Acessibilidade e desempenho](#acessibilidade-e-desempenho)
- [Stack](#stack)
- [Como rodar](#como-rodar)
- [Editando o conteúdo](#editando-o-conteúdo)
- [Arquitetura](#arquitetura)
- [Qualidade](#qualidade)
- [Publicação](#publicação)
- [Créditos e originalidade](#créditos-e-originalidade)

## Visão geral

Site estático de página única que apresenta a trajetória, os projetos, os feitos e as habilidades de Henrique Molinari para recrutadores, clientes e outros desenvolvedores. O conteúdo é separado do código: quem edita o portfólio mexe em arquivos JSON, e a interface se adapta ao que existe. Seção sem dados reais não aparece, e nada é inventado.

<p align="center">
  <img src="docs/img/projetos.png" alt="Seção de projetos: cartões com logo, resumo, tecnologia principal e botões de código e site" width="560">
  <img src="docs/img/mobile.png" alt="Versão mobile do portfólio" width="190">
</p>

## Funcionalidades

- **Projetos vindos do GitHub.** `npm run sync:github` consulta a API pública e grava um snapshot versionado, usado como contingência quando não há rede. A lista `somente` escolhe quais repositórios aparecem; a ordem é sempre alfabética pelo título, com `destaques` opcionais na frente.
- **Página própria para cada projeto** (`#/projeto/<repositório>`): resumo, o que foi criado, conquistas, tecnologias com logo, links para o código e para a aplicação hospedada, e navegação entre projetos. As rotas usam hash, então funcionam em qualquer hospedagem estática.
- **Habilidades com logos.** As tecnologias aparecem com o logotipo oficial da marca (pacote `simple-icons`, mais Java e AWS a partir de arquivos SVG locais). Nomes sem logo cadastrado aparecem só como texto.
- **Feitos e experiência** com links para as publicações originais e etiquetas de tecnologia.
- **Componente de botão único** (`Button`): todos os botões e links com aparência de botão compartilham o mesmo padrão visual, com uma variante principal e uma padrão.
- **SEO e descoberta**: título, descrição, Open Graph, JSON-LD (`Person`), resumo estático no HTML, `robots.txt`, `sitemap.xml` e `llms.txt`, todos gerados no build por `vite-seo.ts`.

## Efeitos visuais

| Efeito | Como foi feito |
|---|---|
| Chuva digital | `canvas` fixo com `requestAnimationFrame`; DPR limitado a 2; 30 fps no mobile; pausa com a aba oculta; resize com debounce; limpeza completa de listeners. |
| Transição entre seções | Colunas de glifos varrem a tela em até 700 ms usando só `transform`, sem forçar layout. |
| Acabamento CRT | Scanlines e vinheta em overlay com `pointer-events: none`. |
| Emblemas dos projetos | Arte original gerada de forma determinística a partir do nome do repositório (grade 5×5 simétrica), usada quando o projeto não tem logo própria. |

Todos os efeitos são desenhados com CSS, `transform`, `opacity` e `requestAnimationFrame`, e pausam quando a aba fica oculta.

## Painel admin

Área escondida para editar o site sem tocar no código e ver os acessos. Para abri-la, clique 10 vezes rápido em "portfólio" no topo da página inicial: aparece o login. Sem esse gesto, `#/admin` leva à página inicial.

- **Edição de conteúdo**: perfil e "sobre", projetos (título, descrição, site, logo, resumo, tecnologias, projetos manuais), feitos, experiência, habilidades, apresentações e **tópicos extras** (seções novas). Salvar vale na hora para todos os visitantes; "voltar ao padrão" descarta as edições de uma aba. As últimas 30 versões ficam em `data/history/`.
- **Contador de acessos**: filtro por dia, semana, mês, ano, tudo ou entre datas (horário de Brasília) e por IP, país, página, origem, navegador, sistema e aparelho; gráficos de acessos e visitantes únicos, horários, rankings, tabela por IP e últimos acessos. O endereço MAC não é acessível por sites, então o painel usa IP e aparelho. Robôs e o dono logado não contam. Após 180 dias o registro perde o IP e a identificação e fica só para contagem, por até 3 anos. Nada disso aparece no site público.
- **Segurança**: senha guardada só como hash `scrypt` em variável de ambiente (nunca no repositório), sessão em cookie `HttpOnly` + `SameSite=Strict` assinado, limite de 5 tentativas de login por IP a cada 15 min, checagem de origem nas escritas, validação e limpeza de todo texto salvo (links só `http(s)`), e cabeçalhos CSP.
- **Como funciona**: [server/](server/) é um servidor Node sem dependências que serve o build e a API (`/api/*`). O conteúdo editado fica em `DATA_DIR` (volume persistente) e é embutido na página como JSON, sem rebuild. Sem o servidor (por exemplo, no `npm run dev` puro), o site usa o conteúdo dos arquivos JSON.

| Variável | Para quê |
|---|---|
| `ADMIN_USER` | Nome do usuário do admin |
| `ADMIN_PASS_HASH` | Hash da senha: `PM_PASSWORD='sua-senha' node scripts/hash-password.mjs` |
| `DATA_DIR` | Pasta de dados persistente (padrão `./data`) |
| `STATIC_DIR` | Pasta do build (padrão `./site`) |
| `PORT` | Porta (padrão 8080) |

Teste local: `npm run build`, depois `STATIC_DIR=dist DATA_DIR=./data ADMIN_USER=... ADMIN_PASS_HASH=... node server/index.mjs`. Para desenvolver a interface com `npm run dev`, deixe o servidor rodando na porta 8080 (o Vite repassa `/api`).

## Acessibilidade e desempenho

- Respeita `prefers-reduced-motion`: a chuva vira um quadro estático, a transição de seções vira corte simples e as animações de CSS são desligadas.
- Link "pular para o conteúdo", navegação completa por teclado, foco visível e contraste AA.
- Verificação automática com axe-core (WCAG A/AA) sobre a página inicial e as páginas de projeto, sem violações.
- Orçamentos: JS inicial até 150 KB gzip (hoje cerca de 96 KB), CLS abaixo de 0,1 e LCP abaixo de 2,5 s. Fonte monoespaçada self-hosted e imagens dos projetos com carregamento sob demanda.

## Stack

React 19 · TypeScript (strict) · Node (servidor do admin, sem dependências) · Vite · Vitest · ESLint · Knip · Playwright (capturas) · axe-core · [simple-icons](https://simpleicons.org/) (CC0) · [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL, via `@fontsource`).

## Como rodar

Requisitos: Node.js 20.19 ou superior (ou 22.12+).

```bash
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Typecheck e build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript sem emitir arquivos |
| `npm test` | Testes unitários (Vitest) |
| `npm run knip` | Detecta arquivos, exports e dependências sem uso |
| `npm run auditar` | Auditoria heurística de estrutura, duplicação, código morto e dependências |
| `npm run sync:github` | Atualiza `src/content/github.snapshot.json` a partir do GitHub |
| `npm run shots` | Capturas em 375, 768 e 1280 px, animadas e com movimento reduzido (requer build) |

## Editando o conteúdo

Tudo fica em `src/content/`:

| Arquivo | Conteúdo |
|---|---|
| `profile.json` | Nome, headline, texto "sobre" (parágrafos separados por linha em branco), localização, foto e links (e-mail e site são opcionais) |
| `experience.json` | `[{ "cargo", "empresa", "periodo?", "inicio?", "fim?", "local?", "descricao?" }]` |
| `achievements.json` | `[{ "titulo", "descricao?", "data?", "link?", "tecnologias?": [] }]` |
| `talks.json` | `[{ "titulo", "evento?", "data?", "link?", "descricao?" }]` |
| `skills.json` | `[{ "categoria", "itens": ["..."] }]`. Com `categoria` vazia, os itens aparecem em uma lista única. Se o arquivo estiver vazio, as habilidades são derivadas das linguagens dos repositórios |
| `project-details.json` | Por repositório: `resumo`, `status?`, `criei[]`, `conquistas[]`, `tecnologias[]`, `nota?`, `imagem?`. Listas vazias ocultam a seção na página do projeto |
| `projects.overrides.json` | `somente` (filtra os repositórios exibidos), `destaques` (vêm primeiro), `ocultar` e `ajustes` por repositório: `titulo`, `descricao`, `imagem` e `site` (endereço da aplicação hospedada, que substitui o do GitHub) |

Para dar logo a um projeto, coloque o arquivo em `public/projects/` e aponte `imagem` em `project-details.json` (ou em `ajustes`, que tem prioridade):

```json
{ "meu-repo": { "imagem": "projects/meu-repo.png" } }
```

Para uma tecnologia ganhar logo, cadastre-a em `src/lib/tech.ts`. Seções sem dados não aparecem no site nem na navegação.

## Arquitetura

```
src/
  content/     JSON editável + loader tipado (loadContent)
  effects/     chuva digital, transição, emblema, hook de reduced-motion
  lib/         regras puras e testadas: projetos, seções visíveis, rotas, texto, emblema, tecnologias, SEO
  sections/    seções da página, página de projeto, Button e TechTag
  admin/       painel admin (carregado sob demanda): login, editores e aba de acessos
  App.tsx      composição, navegação e transições
server/        servidor Node: estáticos, API do admin, autenticação, armazenamento e contador (com testes)
scripts/       sync do GitHub, capturas, auditoria de acessibilidade
docs/          projeto, decisões (ADRs), regras de negócio, convenções, auditoria e checklists
vite-seo.ts    plugin que injeta metadados e emite robots, sitemap e llms.txt
```

As regras de conteúdo ficam em funções puras em `src/lib/`, separadas dos componentes, o que permite testá-las sem renderizar nada. As decisões de arquitetura estão registradas em `docs/adr/`.

## Qualidade

- **Testes unitários** cobrem autenticação, validação do conteúdo salvo, contador e a API do admin de ponta a ponta, além de filtro e ordenação de projetos (inclusive a ordem alfabética), overrides, seções visíveis, rotas, texto, emblema, logos de tecnologia, SEO e carregamento de conteúdo com listas vazias.
- **Análise estática**: ESLint, TypeScript estrito e `npm run knip` para código morto e dependências sem uso.
- **Acessibilidade**: `node scripts/a11y.mjs` roda o axe-core sobre o build (requer `npm run build` e `npm run preview`).

## Publicação

O visitante recebe arquivos estáticos, então o build (`dist/`) funciona em qualquer hospedagem estática (sem o painel admin, que precisa do servidor). Em subcaminho (como `usuario.github.io/repositorio`), defina `VITE_BASE=/repositorio/`. Com o painel, publique o contêiner de [server/Dockerfile](server/Dockerfile) com um volume em `/data` e as variáveis acima:

```bash
VITE_BASE=/ npm run build
```

> No Git Bash do Windows, prefixe com `MSYS_NO_PATHCONV=1`; caso contrário, `/` é convertido em um caminho do Git.

`bash scripts/pack-deploy.sh <pasta>` faz o build e monta o pacote (`Dockerfile`, `server/`, `site/`) em `<pasta>/portfolio.tar.gz`.

## Créditos e originalidade

O tema é uma homenagem. O projeto não usa imagens, vídeos, áudio, logotipos, fontes ou quadros do filme; textos, glifos desenhados e emblemas são originais. A chuva usa caracteres Unicode comuns (katakana, dígitos e símbolos). Os logotipos de tecnologias pertencem aos seus respectivos titulares e são usados apenas para identificá-las.
