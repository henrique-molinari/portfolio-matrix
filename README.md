<div align="center">

# Portfólio Matrix

**Portfólio pessoal de Henrique Molinari, com identidade visual inspirada em Matrix: chuva digital, texto que se decodifica, transições em colunas de glifos e acabamento de terminal CRT.**

[**Ver o site ao vivo →**](https://henrique-molinari.guaxim.com)

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/testes-Vitest-6e9f18?logo=vitest&logoColor=white)
![Acessibilidade](https://img.shields.io/badge/axe--core-0%20viola%C3%A7%C3%B5es-00ff41)

<img src="docs/img/desktop.png" alt="Versão desktop do portfólio: chuva digital ao fundo, nome em destaque e cartões de projeto" width="820">

<img src="docs/img/mobile.png" alt="Versão mobile do portfólio" width="260">

</div>

---

## Destaques

- **Projetos sempre atualizados.** A seção vem da API pública do GitHub (`npm run sync:github`), restrita aos repositórios escolhidos em `somente`; sem essa lista, descarta forks, repositórios arquivados e sem descrição e ordena por estrelas e atividade recente. Há um snapshot versionado como contingência e um arquivo de overrides para ajustes manuais.
- **Página própria para cada projeto** (`#/projeto/<repositório>`): resumo, o que foi criado, conquistas e entregas, tecnologias, logo quando existe e navegação entre projetos. Rotas por hash, então funciona em qualquer hospedagem estática.
- **Conteúdo editável sem tocar no código.** Perfil, experiência, feitos, apresentações e habilidades ficam em arquivos JSON. Seção sem dados reais fica oculta; nada é inventado.
- **Efeitos com critério de engenharia**, não só de estética (veja abaixo).
- **Acessibilidade tratada como requisito**: `prefers-reduced-motion`, navegação por teclado, foco visível, contraste AA e leitura correta dos títulos decodificados por leitores de tela.
- **Leve**: cerca de 78 KB de JavaScript inicial (gzip), fonte mono self-hosted e imagens dos projetos carregadas sob demanda.

## Efeitos

| Efeito | Como foi feito |
|---|---|
| Chuva digital | `canvas` fixo com `requestAnimationFrame`; DPR limitado a 2; 30 fps no mobile; pausa com a aba oculta; resize com debounce; limpeza completa de listeners. |
| Decodificação de texto | Função pura e testada (`src/lib/decode.ts`); dispara ao entrar no viewport e no hover; o texto final fica no DOM para leitores de tela e a largura não muda (sem layout shift). |
| Transição "rain wipe" | Colunas de glifos varrem a tela em até 700 ms usando só `transform`, sem forçar layout. |
| Glitch e CRT | Separação RGB curta apenas em títulos; scanlines e vinheta em overlay com `pointer-events: none`. |
| Emblemas dos projetos | Arte original gerada de forma determinística a partir do nome do repositório (grade 5×5 simétrica). Aceita logo real via override. |

Com `prefers-reduced-motion: reduce`, a chuva vira um quadro estático, a decodificação e as transições viram corte simples e as animações de CSS são desligadas.

## Stack

React 19 · TypeScript (strict) · Vite · Vitest · ESLint · Playwright (capturas) · axe-core (acessibilidade) · [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL, via `@fontsource`).

## Começando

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
| `profile.json` | Nome, headline, texto "sobre", localização e links (e-mail e site são opcionais) |
| `experience.json` | `[{ "cargo", "empresa", "inicio", "fim?", "local?", "descricao?" }]` |
| `achievements.json` | `[{ "titulo", "descricao?", "data?", "link?" }]` |
| `talks.json` | `[{ "titulo", "evento?", "data?", "link?", "descricao?" }]` |
| `skills.json` | `[{ "categoria", "itens": ["..."] }]`. Se vazio, as habilidades são derivadas das linguagens dos repositórios |
| `project-details.json` | Por repositório: `resumo`, `status?`, `criei[]`, `conquistas[]`, `tecnologias[]`, `nota?`, `imagem?`. Listas vazias ocultam a seção na página do projeto |
| `projects.overrides.json` | `somente` (se preenchido, só esses repositórios aparecem; a ordem é sempre alfabética), `destaques`, `ocultar` e `ajustes` por repositório: `titulo`, `descricao`, `imagem` |

Todos os projetos em destaque (PsyASCII Studio, Universo Kart, WaitOrBuy e Extrato.io) têm logo própria e mostram a imagem no cartão e na página; os demais usam um emblema gerado. Para adicionar uma logo, coloque o arquivo em `public/projects/` e aponte `imagem` em `project-details.json` (ou em `ajustes` do `projects.overrides.json`, que tem prioridade):

```json
{ "meu-repo": { "imagem": "projects/meu-repo.png" } }
```

Seções sem dados não aparecem no site nem na navegação.

## Estrutura

```
src/
  content/     JSON editável + loader tipado (loadContent)
  effects/     chuva, decodificação, rain wipe, emblema, hook de reduced-motion
  lib/         regras puras e testadas: projetos, seções visíveis, rotas, texto, emblema, decodificação
  sections/    seções da página e página de projeto
  App.tsx      composição, navegação e transições
scripts/       sync do GitHub, capturas, auditoria de acessibilidade
docs/          projeto, decisões (ADRs), regras de negócio, convenções, auditoria e checklists
```

## Qualidade

- Testes unitários cobrem as regras de conteúdo (filtro e ordenação de projetos, overrides, seções visíveis, rotas, texto), decodificação, emblema e carregamento de conteúdo com listas vazias.
- Código morto e dependências sem uso: `npm run knip`. Decisões em `docs/adr/`, regras em `docs/regras-de-negocio.md`.
- Auditoria automática com axe-core (WCAG A/AA): `node scripts/a11y.mjs` (requer build).
- Orçamentos: JS inicial até 150 KB gzip, CLS abaixo de 0,1, LCP abaixo de 2,5 s.

## Publicação

O site é estático: gere o build e publique o conteúdo de `dist/` em qualquer hospedagem (Netlify, Vercel, GitHub Pages, servidor próprio com nginx). Em hospedagem sob subcaminho (como `usuario.github.io/repositorio`), defina `VITE_BASE=/repositorio/`.

```bash
VITE_BASE=/ npm run build
```

> No Git Bash do Windows, prefixe com `MSYS_NO_PATHCONV=1`; caso contrário, `/` é convertido em um caminho do Git.

## Créditos e originalidade

O tema é uma homenagem. O projeto não usa imagens, vídeos, áudio, logotipos, fontes ou quadros do filme; textos, glifos desenhados e emblemas são originais. A chuva usa caracteres Unicode comuns (katakana, dígitos e símbolos).
