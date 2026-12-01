# AGENTS — Change-Makers Platform conventions

Adapted from `s-social/docs/AGENTS.md`.

## Module structure (light modular monolith)

One deployable (Firebase Hosting + Cloudflare Workers) with feature modules
behind front doors. Nuxt owns routing/catalog directories (pages, components,
composables stay where Nuxt expects). Modularity lives in `server/<module>/`
and `shared/<module>/` plus one import rule:

- **Kernel** (`server/utils/`, `shared/utils/`, app-wide composables) — import freely.
- **Module** (`server/auth/`, `shared/auth/`, …) — code outside imports only through front door (`index.ts`), never deep path. Inside module, relative imports fine.

Current modules (planned): `auth`, `campaigns`, `projects`, `threads`, `vault`, `payments`.

When adding a feature, put server logic in `server/<module>/` and isomorphic rules in `shared/<module>/` from day one; add front door (`index.ts`) in same commit.

## Conventional commits

All commits follow Conventional Commits: `<type>(<scope>): <subject>`
Types: feat, fix, chore, docs, refactor, test, build, style.
Scope: subsystem, e.g. (auth), (vault), (portal). Omit when repo-wide.

## Tooling commands

Run from app dir (apps/portal, apps/hub, apps/vault) or root with filters:
- `pnpm lint` — ESLint (flat config).
- `pnpm typecheck` — `nuxt typecheck` (vue-tsc).
- `pnpm test` — Vitest.

Green lint + typecheck gate every merge.

## CI

CI (GitHub Actions or GitLab) mirrors local checks in install, verify, test,
build, deploy stages. See `.github/workflows/ci.yml` (to be added).

## Test-First Development (mandatory)

Write or update test code from requirement before implementation code. For every
behavior-changing increment. Translate acceptance criteria into assertions first
(REQUIREMENTS.md §9). Use Playwright for user-visible flows, Vitest for unit
and UI/component, integration/API tests for server and database contracts.

API integration gate: for any change to server handler, HTTP/API contract,
Firestore schema, security rules, or transaction, write/update integration/API
test before implementation and run to confirm expected failure.

Run focused tests before implementation; confirm they fail because behavior
missing, not setup broken. Then implement; rerun. If cannot run due to env,
keep test code, record blocker, do not silently treat as verified.

See `docs/TEST_WORKFLOW.md`. Do not run regression reset without permission.

## Regression Verification (mandatory)

After any code change, run `./scripts/regression_local.sh` (from repo root).
If it fails, fix the underlying issue and re-run until it passes completely
(all lint, typecheck, build, E2E tests green). Do not declare a task done or
deploy while regression is red. Record the result in docs/PROGRESS.md / docs/LOG.md.