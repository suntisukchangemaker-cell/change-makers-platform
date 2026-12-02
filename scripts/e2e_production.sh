#!/usr/bin/env bash
# Run read-only Playwright smoke E2E against production URLs.
# Usage: ./scripts/e2e_production.sh [portal|hub|vault|all]
set -euo pipefail

APP="${1:-all}"
case "$APP" in
  portal|hub|vault|all) ;;
  *) echo "Unknown app: $APP (use portal|hub|vault|all)" >&2; exit 1 ;;
esac

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

run_app() {
  local app="$1"
  local url=""
  case "$app" in
    portal) url="https://change-makers.pages.dev" ;;
    hub) url="https://hub-change-makers.pages.dev" ;;
    vault) url="https://vault-change-makers.pages.dev" ;;
  esac
  echo "=== E2E production smoke: $app ($url) ==="
  cd "$REPO_ROOT/apps/$app"
  PLAYWRIGHT_BASE_URL="$url" npx playwright test tests/e2e/production-smoke.spec.ts
  echo "=== $app: PASS ==="
  cd "$REPO_ROOT"
}

if [[ "$APP" == "all" ]]; then
  run_app portal
  run_app hub
  run_app vault
else
  run_app "$APP"
fi

echo "=== Production E2E smoke: PASS ==="
