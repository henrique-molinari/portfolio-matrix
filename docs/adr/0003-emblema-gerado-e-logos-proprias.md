# ADR-0003: Emblema gerado e só logos de repositórios do próprio dono

- Status: aceito
- Data: 2026-12-19

## Contexto
Os cartões precisam de imagem, mas só 2 repositórios têm logo real; a regra de originalidade proíbe material do filme.

## Alternativas consideradas
1. **Emblema SVG determinístico por nome (hash FNV-1a → grade 5×5 simétrica) + logo real quando existir** (escolhida).
2. Usar ícone padrão do framework ou capturas de tela: ícones padrão não identificam o projeto; capturas exigem manutenção.
3. Imagens geradas por IA: custo e risco de direitos, sem verificação de autoria.

## Decisão
Opção 1. Logo entra via `imagem` em `project-details.json` ou `projects.overrides.json`.

## Consequências
- Positivas: identidade visual consistente, sem peso extra, sem direitos de terceiros.
- Negativas: emblemas são abstratos, não a marca do projeto.
- Reavaliar se: o dono fornecer logos para os demais projetos.
