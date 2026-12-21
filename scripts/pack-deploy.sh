#!/usr/bin/env bash
# Monta o pacote de publicação (Dockerfile + server/ + site/) e gera o .tar.gz. Uso: bash scripts/pack-deploy.sh <pasta-de-saída>
set -euo pipefail
OUT="${1:?informe a pasta de saída}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$OUT" && mkdir -p "$OUT/server"
(cd "$ROOT" && MSYS_NO_PATHCONV=1 VITE_BASE=/ npm run build)
cp -r "$ROOT/dist" "$OUT/site"
cp "$ROOT/server/Dockerfile" "$OUT/Dockerfile"
cp "$ROOT"/server/*.mjs "$ROOT/server/package.json" "$OUT/server/"
rm -f "$OUT"/server/*.test.mjs
(cd "$OUT" && tar -czf portfolio.tar.gz Dockerfile server site)
echo "pacote: $OUT/portfolio.tar.gz"
