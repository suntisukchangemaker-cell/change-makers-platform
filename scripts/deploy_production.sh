#!/usr/bin/env bash
#
# deploy_production.sh — deploy all 3 apps to Cloudflare Pages (production).
# Account: suntisuk.changemaker@gmail.com (78bd83d9d23ac92194ace8186a898b94)
#
# Usage: ./scripts/deploy_production.sh [portal|hub|vault|all]
# Default: all
#
# Reads CLOUDFLARE_API_TOKEN from env or ~/.config/cloudflare/pages.env

set -euo pipefail

APP="${1:-all}"
case "$APP" in
  portal|hub|vault|all) ;;
  *) echo "Unknown app: $APP (use portal|hub|vault|all)" >&2; exit 1 ;;
esac

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# Load token from env file if not set
if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  for envfile in "$HOME/.config/cloudflare/pages.env" "$HOME/.config/jcode/cloudflare-suntisuk.env"; do
    if [[ -f "$envfile" ]]; then
      # shellcheck disable=SC1090
      source "$envfile"
      break
    fi
  done
fi

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  echo "ERROR: CLOUDFLARE_API_TOKEN is not set." >&2
  echo "Set it via: export CLOUDFLARE_API_TOKEN=<token>" >&2
  echo "Or create ~/.config/cloudflare/pages.env with CLOUDFLARE_API_TOKEN=<token>" >&2
  exit 1
fi

export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-78bd83d9d23ac92194ace8186a898b94}"

deploy_app() {
  local app="$1"
  local project=""
  case "$app" in
    portal) project="change-makers" ;;
    hub) project="hub-change-makers" ;;
    vault) project="vault-change-makers" ;;
    *) project="change-makers-$app" ;;
  esac
  echo "=== Deploying $app (project: $project) ==="
  cd "$REPO_ROOT/apps/$app"
  pnpm build
  npx wrangler pages deploy dist --project-name="$project" --branch=main
  echo "=== $app deployed ==="
  cd "$REPO_ROOT"
}

if [[ "$APP" == "all" ]]; then
  deploy_app portal
  deploy_app hub
  deploy_app vault
else
  deploy_app "$APP"
fi

echo "=== Deployments complete ==="
echo "=== Running post-deploy production E2E smoke ==="
"$REPO_ROOT/scripts/e2e_production.sh" "$APP"
echo "=== All deployments + production E2E complete ==="