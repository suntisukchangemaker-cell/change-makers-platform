# AGENTS — Change-Makers Platform

Project conventions live in `docs/AGENTS.md`. Key mandatory rules:

## Test-First Development (mandatory)
Write or update test code from the requirement before writing production code,
for every behavior-changing increment. Translate acceptance criteria into
assertions first (see `docs/TEST_WORKFLOW.md`).

## Regression Verification (mandatory)
After any code change, run `./scripts/regression_local.sh` from the repo root.
If it fails, fix the issue and re-run until it passes completely. Do not
declare a task done or deploy while regression is red.

## Tooling
- `pnpm lint` — ESLint
- `pnpm typecheck` — `nuxt typecheck`
- `pnpm test` — Vitest
- `./scripts/regression_local.sh` — full local regression gate
- `./scripts/deploy_production.sh` — deploy all 3 apps to Cloudflare Pages

See `docs/AGENTS.md` for full conventions.