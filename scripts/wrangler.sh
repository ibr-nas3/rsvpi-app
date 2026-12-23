#!/usr/bin/env bash
# Run wrangler with Cloudflare credentials injected from Infisical (project in .infisical.json).
# Usage: scripts/wrangler.sh <wrangler args...>     e.g. scripts/wrangler.sh deploy
# INFISICAL_ENV picks the environment (default: prod).
set -euo pipefail
cd "$(dirname "$0")/.."
export INFISICAL_API_URL="${INFISICAL_API_URL:-https://eu.infisical.com/api}"
exec infisical run --env "${INFISICAL_ENV:-prod}" --silent -- bash -c '
  export CLOUDFLARE_API_TOKEN="$CF_SUPERADMIN_TOKEN" CLOUDFLARE_ACCOUNT_ID="$CF_ACCOUNT_ID"
  unset CF_SUPERADMIN_TOKEN
  exec npx wrangler "$@"' wrangler "$@"
