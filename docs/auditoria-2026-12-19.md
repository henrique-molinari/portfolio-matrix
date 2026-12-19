# Relatório de auditoria: Portfólio Matrix (2026-12-19)

## Resumo
Projeto pequeno e saudável: sem ciclos, sem duplicação, sem segredos, sem vulnerabilidades conhecidas. Os achados foram regras de apresentação dentro de componentes, um módulo morto e exports sem uso; todos corrigidos nesta rodada.

## Premissas
Site estático sem backend/banco/API própria (ADR-0001). Capítulos do kit sobre banco, APIs, camadas backend e DDD foram avaliados como **não aplicáveis**. Rodado: `scripts/auditar.sh`, knip, jscpd, madge, `npm audit`, gitleaks.

## Achados
| # | Gravidade | Onde (antes) | Achado | Situação |
|---|---|---|---|---|
| 1 | MÉDIA | `src/sections/Sections.tsx` (`SECTIONS`, `shortText`, `date`, contagem de linguagens) | Regras de negócio/formatação dentro do componente, sem teste | Movidas para `src/lib/sections.ts`, `text.ts`, `projects.ts` com testes |
| 2 | MÉDIA | `Sections.tsx` (151 linhas) | Componente com várias responsabilidades (painel, cartão, seções) | Dividido em `Panel`, `ProjectCard`, `Sections` (109 linhas) |
| 3 | BAIXA | `src/lib/storage.ts` | Módulo morto (nunca importado) | Removido |
| 4 | BAIXA | `emblem.ts` (`hash`), 6 tipos em `content/index.ts` | Exports sem uso | Deixaram de ser exportados |
| 5 | BAIXA | `ext` duplicado em 2 arquivos; `projectImage` exportada de uma página e importada por outra | Duplicação de conhecimento / dependência entre componentes | Centralizados em `src/sections/shared.ts` |
| 6 | BAIXA | `content/index.ts` e `ProjectPage.tsx` | Derivação de linguagens e vizinhos feita inline | `languagesByUse` e `neighbors` em `lib/projects.ts` |
| 7 | BAIXA | Raiz | Sem documentação de projeto, decisões e regras | Criados `PROJETO.md`, `adr/`, `regras-de-negocio.md`, `convencoes.md` |

Evidências de ausência de problemas: `jscpd` 0 clones (22 arquivos); `madge` sem dependências circulares; `npm audit` 0 vulnerabilidades; `gitleaks` sem vazamentos em 15 commits; sem `any`, `innerHTML`, `eval`, TODO/FIXME; links externos com `rel="noopener noreferrer"`.

## Falsos positivos do knip tratados
`scripts/*.mjs` aparecem como "sem uso" por serem executados pela CLI; declarados como entradas em `knip.json`.

## Recomendação (decisão relevante: ferramenta de código morto)
- A) knip como devDependency (escolhida): detecção completa, custo de uma dependência de desenvolvimento.
- B) Só `tsc --noUnusedLocals`: não enxerga arquivos/exports órfãos.
- Mudaria de ideia se: knip gerar ruído constante. Ver ADR-0004.

## Não analisado / não verificado
- Lighthouse (LCP, CLS, Acessibilidade ≥ 95) e FPS reais.
- Cabeçalhos HTTP de segurança (CSP, etc.) são do servidor de hospedagem; não há configuração no repositório. Sugestão manual: CSP restritiva no nginx, após testar com o site.
- Verificação em dispositivo real das páginas de projeto.

## Verificação após as mudanças
`npm run lint`, `typecheck`, `test` (33 testes), `knip` limpos; build 77,8 KB gzip; axe sem violações (início, WaitOrBuy, telos); navegação card → projeto → voltar OK em 1280 e 375 px.

## Referências
Kit de desenvolvimento (docs/kit-desenvolvimento, local): capítulos 03, 04, 08, 09, 10, 11, 12, 13, 15.
