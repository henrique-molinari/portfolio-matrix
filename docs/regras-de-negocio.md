# Regras de negócio (de conteúdo)

Cada regra tem um único dono no código e um teste. O domínio aqui é "o que aparece no portfólio".

## RN-001: Seção sem dados fica oculta
- Condição: cada seção só aparece se tiver dados (`sobre` preenchido; listas não vazias; ao menos um link de contato).
- Dono: `src/lib/sections.ts` (`visibleSections`). Testes: `src/lib/sections.test.ts`.

## RN-002: Quais repositórios viram projetos
- Excluir forks, arquivados e sem descrição. Ordenar por estrelas (desc) e depois por `pushed_at` (mais recente primeiro).
- Dono: `src/lib/projects.ts` (`filterAndSort`). Testes: `projects.test.ts`.

## RN-003: Ajustes manuais prevalecem
- `somente` (se preenchido) limita a lista a esses repositórios, na ordem dada, mesmo sem descrição no GitHub (a descrição vem de `project-details.json`); `ocultar` remove; `destaques` vêm primeiro na ordem dada; `ajustes` trocam título, descrição e imagem.
- Dono: `applyOverrides`. Ajuste de imagem tem prioridade sobre a de `project-details.json` (`src/content/index.ts`).

## RN-004: Honestidade de conteúdo
- Nunca inventar cargo, empresa, data, número, prêmio ou apresentação. "Conquistas e entregas" de um projeto vêm só do que o README afirma; sem dado, a seção da página some.
- Dono: dados em `src/content/*.json`; normalização descarta itens incompletos (`loadContent`). Testes: `src/content/index.test.ts`.

## RN-005: Habilidades derivadas
- Se `skills.json` estiver vazio, listar as linguagens dos projetos, da mais usada à menos usada.
- Dono: `languagesByUse` (`projects.ts`) usada por `loadContent`.

## RN-006: Rotas
- `#`, `#/` e vazio → início; `#/projeto/<repo>` → projeto; qualquer outro hash (âncoras) não troca de página.
- Dono: `src/lib/route.ts`. Testes: `route.test.ts`.

## RN-007: Movimento respeita o usuário
- Com `prefers-reduced-motion`, nenhum efeito animado (chuva estática, sem decodificação nem transição); animações pausam com `document.hidden`.
- Dono: `src/effects/useReducedMotion.ts` e cada efeito.
