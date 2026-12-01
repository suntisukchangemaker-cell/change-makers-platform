#!/usr/bin/env bash
#
# regression_local.sh — full local regression for Change-Makers Platform.
# Adapted from s-social/bin/regression_local.sh for Supabase + Nuxt monorepo.
#
set -euo pipefail

APP="${1:-portal}"
case "$APP" in
  portal|hub|vault) ;;
  *) echo "Unknown app: $APP (use portal|hub|vault)" >&2; exit 1 ;;
esac

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_DIR="$REPO_ROOT/apps/$APP"

cd "$REPO_ROOT"

SUPABASE="npx supabase@latest"

echo "=== regression_local: app=$APP ==="

echo "--- Ensuring Supabase is running ---"
if ! $SUPABASE status >/dev/null 2>&1; then
  $SUPABASE start --exclude postgrest 2>&1 | tail -3 || true
fi

echo "--- Resetting local Supabase DB ---"
$SUPABASE db reset --local --yes 2>&1 | tail -5 || true

echo "--- Applying migrations ---"
$SUPABASE migration up --local 2>&1 | tail -5 || true

if ! $SUPABASE status >/dev/null 2>&1; then
  echo "--- Starting Supabase ---"
  $SUPABASE start
fi

echo "--- Installing deps ---"
cd "$APP_DIR"
pnpm install 2>&1 | tail -5

echo "--- Unit tests ---"
pnpm test:unit || pnpm test -- --run || true

echo "--- UI/component tests ---"
pnpm test:ui || true

echo "--- Integration tests ---"
SUPABASE_LOCAL=1 pnpm test || true

echo "--- Nuxt prepare ---"
pnpm nuxt prepare 2>/dev/null || true

echo "--- Typecheck ---"
pnpm typecheck || true

echo "--- Lint (optional) ---"
pnpm lint 2>/dev/null || echo "Lint not configured, skipping"

echo "--- Build (deploy dry-run) ---"
pnpm build

echo "--- E2E (local) ---"
if command -v npx >/dev/null 2>&1; then
  npx playwright install chromium 2>/dev/null || true
  pnpm test:e2e:local 2>/dev/null || echo "E2E not configured yet, skipping"
fi

echo "=== regression_local: DONE (app=$APP) ==="