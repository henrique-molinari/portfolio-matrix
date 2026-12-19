#!/usr/bin/env bash
# auditar.sh: coleta sinais (heurísticas) para auditoria de arquitetura, duplicação e código morto.
#
# Uso:   bash docs/kit-desenvolvimento/scripts/auditar.sh [raiz-do-projeto]
# Saída: imprime na tela e salva em <raiz>/auditoria-saida.txt
#
# Princípios:
#  - NÃO instala nada e NÃO altera o projeto (somente leitura, exceto o arquivo de saída).
#  - Só executa ferramentas que já estejam instaladas; as demais são listadas como "não disponível".
#  - Os resultados são PISTAS, não veredito. Confirme cada item lendo o código (ver 10-codigo-morto.md).
#  - Flags de ferramentas mudam entre versões: se um comando falhar, verifique a documentação da versão.

set -u
ROOT="${1:-.}"
cd "$ROOT" || { echo "Pasta inválida: $ROOT" >&2; exit 1; }
OUT="auditoria-saida.txt"
: > "$OUT"

EXCLUDES='(^|/)(node_modules|\.git|dist|build|out|target|vendor|\.venv|venv|__pycache__|\.next|\.nuxt|coverage|\.idea|\.vscode|bin|obj)(/|$)'

log()  { printf '%s\n' "$*" | tee -a "$OUT"; }
sec()  { log ""; log "=================================================="; log "$*"; log "=================================================="; }
have() { command -v "$1" >/dev/null 2>&1; }
local_bin() { [ -x "node_modules/.bin/$1" ]; }
run()  { # run <descrição> <comando...>
  local desc="$1"; shift
  log ""; log "--- $desc"
  log "\$ $*"
  "$@" 2>&1 | head -n 200 | tee -a "$OUT"
}

list_files() { # lista arquivos do projeto (respeita git quando existir)
  if have git && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git ls-files --cached --others --exclude-standard
  else
    find . -type f 2>/dev/null | sed 's|^\./||'
  fi | grep -Ev "$EXCLUDES" | grep -Fxv "$OUT"
}

sec "0. CONTEXTO"
log "Raiz: $(pwd)"
log "Data: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
[ -f docs/PROJETO.md ] && log "docs/PROJETO.md: encontrado" || log "docs/PROJETO.md: AUSENTE (preencha usando 16-templates.md)"
[ -d docs/adr ] && log "docs/adr: encontrado" || log "docs/adr: ausente"

# Detecção de stack
STACKS=""
[ -f package.json ] && STACKS="$STACKS js/ts"
{ [ -f pyproject.toml ] || [ -f requirements.txt ] || [ -f setup.py ]; } && STACKS="$STACKS python"
[ -f go.mod ] && STACKS="$STACKS go"
[ -f Cargo.toml ] && STACKS="$STACKS rust"
{ [ -f pom.xml ] || [ -f build.gradle ] || [ -f build.gradle.kts ]; } && STACKS="$STACKS java/kotlin"
{ ls ./*.csproj ./*.sln >/dev/null 2>&1; } && STACKS="$STACKS dotnet"
[ -f composer.json ] && STACKS="$STACKS php"
[ -f Gemfile ] && STACKS="$STACKS ruby"
log "Stacks detectadas:${STACKS:- nenhuma (verifique manualmente)}"

sec "1. ESTRUTURA: pastas esperadas (04-estrutura-de-pastas.md)"
for d in backend frontend database contracts docs infra scripts tests; do
  [ -d "$d" ] && log "[ok]  $d/" || log "[--]  $d/ (ausente; pode ser intencional, conforme o nível adotado)"
done
log ""
log "Pastas de camada encontradas (domain/application/infrastructure/interface):"
find . -type d \( -iname domain -o -iname dominio -o -iname application -o -iname aplicacao -o -iname infrastructure -o -iname infra -o -iname interface -o -iname interfaces \) 2>/dev/null | grep -Ev "$EXCLUDES" | sort | tee -a "$OUT"

sec "2. TAMANHO: arquivos grandes (> 400 linhas; indício de baixa coesão)"
list_files | grep -E '\.(js|jsx|ts|tsx|vue|svelte|py|go|rs|java|kt|cs|php|rb|sql)$' | while read -r f; do
  [ -f "$f" ] && n=$(wc -l < "$f") && [ "$n" -gt 400 ] && echo "$n $f"
done | sort -rn | head -n 40 | tee -a "$OUT"

sec "3. VIOLAÇÃO DE CAMADA (heurística): domínio importando framework/infra"
# Ajuste PATTERN ao seu stack. Casa nomes comuns de frameworks/ORMs/HTTP/UI em arquivos dentro de pastas domain/dominio.
PATTERN='(express|fastify|koa|nestjs|@nestjs|react|vue|svelte|axios|typeorm|prisma|sequelize|mongoose|knex|sqlalchemy|django|flask|fastapi|pydantic_settings|requests|gorm|gin-gonic|labstack/echo|net/http|database/sql|javax\.persistence|jakarta\.persistence|org\.springframework|hibernate|Microsoft\.EntityFrameworkCore|Microsoft\.AspNetCore|Illuminate|ActiveRecord|diesel|sqlx|actix|rocket|axum)'
FOUND=0
while read -r f; do
  case "$f" in
    *domain/*|*dominio/*|*/domain.*) ;;
    *) continue ;;
  esac
  if grep -nEi "^\s*(import|from|using|use|require|#include)\b.*$PATTERN|require\(.*$PATTERN" "$f" >/dev/null 2>&1; then
    FOUND=1
    log "$f"
    grep -nEi "^\s*(import|from|using|use|require|#include)\b.*$PATTERN|require\(.*$PATTERN" "$f" | head -n 5 | tee -a "$OUT"
  fi
done < <(list_files | grep -E '\.(js|jsx|ts|tsx|py|go|rs|java|kt|cs|php|rb)$')
[ "$FOUND" -eq 0 ] && log "Nenhuma ocorrência detectada (ou não há pasta domain/dominio)."

sec "4. REGRA DE NEGÓCIO / SQL FORA DO LUGAR (heurística)"
log "SQL cru fora de infrastructure/database/migrations/tests (candidatos):"
list_files | grep -E '\.(js|jsx|ts|tsx|py|go|rs|java|kt|cs|php|rb)$' | grep -Eiv '(infrastructure|infra|database|migrations|repositor|test|spec|__tests__|seed)' | while read -r f; do
  grep -HnEi '\b(SELECT\s+.+\s+FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b' "$f" 2>/dev/null | head -n 3
done | head -n 60 | tee -a "$OUT"
log ""
log "fetch/axios direto em componentes de UI (candidatos; preferir camada api/):"
list_files | grep -E '\.(jsx|tsx|vue|svelte)$' | grep -Ev '(/api/|api-client|/services?/|test|spec)' | while read -r f; do
  grep -HnE '\b(fetch|axios)\s*(\(|\.)' "$f" 2>/dev/null | head -n 2
done | head -n 60 | tee -a "$OUT"

sec "5. DÍVIDA MARCADA: TODO/FIXME/HACK e código comentado"
list_files | grep -E '\.(js|jsx|ts|tsx|vue|svelte|py|go|rs|java|kt|cs|php|rb|sql|css|scss)$' | while read -r f; do
  grep -HnE '\b(TODO|FIXME|HACK|XXX)\b' "$f" 2>/dev/null
done | head -n 80 | tee -a "$OUT"
log ""
log "Possível código comentado (linhas que parecem código; heurística ruidosa):"
list_files | grep -E '\.(js|jsx|ts|tsx|java|kt|cs|go|rs|php)$' | while read -r f; do
  grep -HnE '^\s*//\s*(if|for|while|return|const|let|var|function|class|import|await|public|private|def)\b.*[;{}()]\s*$' "$f" 2>/dev/null | head -n 3
done | head -n 60 | tee -a "$OUT"
list_files | grep -E '\.py$' | while read -r f; do
  grep -HnE '^\s*#\s*(if|for|while|return|def|class|import|from)\b.*[:()]\s*$' "$f" 2>/dev/null | head -n 3
done | head -n 40 | tee -a "$OUT"

sec "6. DUPLICAÇÃO (jscpd, se disponível)"
if local_bin jscpd; then
  run "jscpd (local)" node_modules/.bin/jscpd . --min-lines 8 --min-tokens 70 --ignore "**/node_modules/**,**/dist/**,**/build/**,**/.git/**,**/vendor/**,**/*.min.js" --reporters console
elif have jscpd; then
  run "jscpd" jscpd . --min-lines 8 --min-tokens 70 --ignore "**/node_modules/**,**/dist/**,**/build/**,**/.git/**,**/vendor/**,**/*.min.js" --reporters console
else
  log "jscpd não disponível. Opção: instalar (npm i -D jscpd) e rodar novamente. Não instalado automaticamente."
fi

sec "7. CÓDIGO MORTO / NÃO USADO, por stack (somente ferramentas já instaladas)"
case "$STACKS" in *js/ts*)
  if local_bin knip; then run "knip" node_modules/.bin/knip
  else log "knip não instalado (sugestão: npm i -D knip)."; fi
  if local_bin depcheck; then run "depcheck" node_modules/.bin/depcheck
  else log "depcheck não instalado (opcional: knip também cobre dependências)."; fi
  if local_bin madge; then
    for src in src backend/src frontend/src; do
      [ -d "$src" ] && run "madge: dependências circulares em $src" node_modules/.bin/madge --circular --extensions ts,tsx,js,jsx "$src"
    done
  else log "madge não instalado (ciclos). Alternativa: dependency-cruiser."; fi
  if local_bin depcruise; then
    [ -f .dependency-cruiser.js ] || [ -f .dependency-cruiser.cjs ] && run "dependency-cruiser" node_modules/.bin/depcruise src --config
  fi
  if [ -f tsconfig.json ] && local_bin tsc; then
    run "tsc noUnusedLocals/Parameters (sem emitir)" node_modules/.bin/tsc --noEmit --noUnusedLocals --noUnusedParameters
  fi
;; esac
case "$STACKS" in *python*)
  if have ruff; then run "ruff: imports/variáveis não usados (F401,F841)" ruff check --select F401,F841 .
  else log "ruff não disponível."; fi
  if have vulture; then run "vulture (confiança >= 80)" vulture . --min-confidence 80
  else log "vulture não disponível (pip install vulture)."; fi
  if have deptry; then run "deptry (dependências)" deptry .
  else log "deptry não disponível (opcional)."; fi
  if have lint-imports; then run "import-linter" lint-imports
  else log "import-linter não disponível (contratos de camadas)."; fi
;; esac
case "$STACKS" in *go*)
  if have go; then run "go vet" go vet ./...; fi
  if have staticcheck; then run "staticcheck (U1000 = não usado)" staticcheck -checks U1000 ./...
  else log "staticcheck não disponível."; fi
  if have deadcode; then run "deadcode" deadcode ./...
  else log "deadcode não disponível (golang.org/x/tools/cmd/deadcode)."; fi
;; esac
case "$STACKS" in *rust*)
  if have cargo; then run "cargo check (avisos de dead_code/unused)" cargo check --all-targets; fi
  if have cargo-machete; then run "cargo machete (dependências)" cargo machete
  else log "cargo-machete não disponível (opcional)."; fi
;; esac
case "$STACKS" in *java/kotlin*)
  log "Java/Kotlin: use inspeções da IDE, PMD, detekt (Kotlin) e ArchUnit para camadas; jdeps para dependências."
;; esac
case "$STACKS" in *dotnet*)
  log ".NET: habilite analisadores Roslyn (IDE0051/IDE0052/IDE0060) e NetArchTest para camadas."
;; esac
case "$STACKS" in *php*)
  if [ -x vendor/bin/phpstan ]; then run "phpstan" vendor/bin/phpstan analyse
  else log "phpstan não instalado (opcional)."; fi
;; esac
case "$STACKS" in *ruby*)
  if have rubocop; then run "rubocop (Lint)" rubocop --only Lint
  else log "rubocop não disponível."; fi
;; esac

sec "8. ARQUIVOS POSSIVELMENTE ÓRFÃOS (heurística por nome; confirmar manualmente)"
# Arquivo cujo nome-base não aparece em nenhum outro arquivo do projeto.
list_files | grep -E '\.(js|jsx|ts|tsx|vue|svelte|py|go|rs|java|kt|cs|php|rb)$' | while read -r p; do
  b=$(basename "$p")
  # filtra pelo NOME do arquivo (não pelo caminho) para não descartar pastas como "domain"
  printf '%s' "$b" | grep -Eiq '^(index|main|app|__init__|setup|conftest|manage)\.|test|spec|config|migrat' || printf '%s\n' "$p"
done > /tmp/auditar_src.$$ 2>/dev/null
COUNT=0
while read -r f; do
  base=$(basename "$f"); name="${base%.*}"
  [ ${#name} -lt 4 ] && continue
  hits=$(list_files | grep -Ev "^$f$" | xargs grep -lF -- "$name" 2>/dev/null | head -n 1)
  if [ -z "$hits" ]; then
    log "$f"; COUNT=$((COUNT+1))
    [ "$COUNT" -ge 50 ] && { log "(limitado a 50)"; break; }
  fi
done < /tmp/auditar_src.$$
rm -f /tmp/auditar_src.$$
[ "$COUNT" -eq 0 ] && log "Nenhum candidato óbvio."
log "ATENÇÃO: arquivos usados por convenção de framework, config, DI ou reflexão podem aparecer aqui como falso positivo."

sec "9. DEPENDÊNCIAS E SEGURANÇA (somente se as ferramentas existirem)"
case "$STACKS" in *js/ts*) have npm && [ -f package-lock.json ] && run "npm audit (resumo)" npm audit --omit=dev --audit-level=high;; esac
case "$STACKS" in *python*) have pip-audit && run "pip-audit" pip-audit;; esac
case "$STACKS" in *go*) have govulncheck && run "govulncheck" govulncheck ./...;; esac
log "Segredos: procure por chaves/senhas no repositório com gitleaks/trufflehog, se disponíveis."
{ have gitleaks && run "gitleaks" gitleaks detect --no-banner --redact; } || true

sec "10. GIT: arquivos que mais mudam (churn, últimos 12 meses; pontos de dor)"
if have git && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git log --since="12 months ago" --name-only --pretty=format: 2>/dev/null | grep -v '^$' | grep -Ev "$EXCLUDES" | sort | uniq -c | sort -rn | head -n 25 | tee -a "$OUT"
else
  log "Não é um repositório git."
fi

sec "FIM"
log "Saída salva em: $(pwd)/$OUT"
log "Próximo passo: entregue este arquivo à IA junto com 01-INSTRUCOES-PARA-LLM.md. Lembre: são pistas, não vereditos."
