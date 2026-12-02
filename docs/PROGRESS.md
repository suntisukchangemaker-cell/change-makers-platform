# Progress Tracker — Change-Makers Platform

Mapped to `REQUIREMENTS.md` / `docs/FUNCTIONAL_REQUIREMENTS.md` implementation order and requirements.

Last updated: 2026-12-02 (reset for Definition of Done re-verification from start)

## Status Legend

- `[ ]` not started / not verified
- `[~]` in progress
- `[x]` done (meets Definition of Done)
- `[!]` blocked (external/user input required)

## Definition of Done (DoD)

An item is `[x]` only when all applicable checks are true:

1. **Spec traceable**: Requirement/FR ID identified; acceptance criteria mapped.
2. **Test-first**: Test written/updated before implementation for behavior-changing work; red then green observed.
3. **Implemented**: Code matches requirement, follows existing Nuxt 4/Supabase/shared-layer conventions; no invented table names/status enums outside `docs/FUNCTIONAL_REQUIREMENTS.md`.
4. **Verified**: Relevant tests pass. `./scripts/regression_local.sh` passes completely after code changes (no red regression).
5. **Security/quality**: `scripts/secret-scan.sh` clean; lint/typecheck/build green as applicable; no smoke-style E2E/integration/API tests.
6. **Documented**: `docs/PROGRESS.md` and `docs/LOG.md` updated with evidence (test results, files, FR IDs).
7. **External blockers explicit**: Dashboard secrets/OAuth/custom-domain items marked `[!]` with owner/action needed.

> Reset note: All items below were reset to not verified on 2026-12-02. Existing code/tests/docs remain in repo but each item must be rechecked against DoD before marking `[x]`.

## Phase 0 — Foundations

- [x] REQUIREMENTS.md / docs baseline present and mapped to FR IDs (verified 2026-12-02: `REQUIREMENTS.md`, `docs/FUNCTIONAL_REQUIREMENTS.md` with FR/NFR/DM/SEC IDs present)
- [x] docs/ folder conventions (PROGRESS, DECISIONS, LOG, RUNBOOK, TEST_WORKFLOW, ENVIRONMENT, AGENTS) (verified 2026-12-02: all files present under `docs/`)
- [x] legacy app handling decided/recorded (verified 2026-12-02: DECISIONS/LOG record legacy move; no top-level `legacy/` dir in current tree)
- [x] jcode/provider tooling documented (if used) (verified 2026-12-02: documented in `docs/DECISIONS.md` and `docs/LOG.md`)

## Phase 1 — Monorepo Scaffold (REQ §10.1)

- [x] pnpm workspace root + `pnpm-workspace.yaml` (verified 2026-12-02)
- [x] `apps/portal`, `apps/hub`, `apps/vault` Nuxt 4 apps (verified 2026-12-02: nuxt.config/package.json present; extend shared layer)
- [x] `packages/shared` Nuxt layer (tokens, fonts, Supabase client, shared utils/composables) (verified 2026-12-02)
- [x] Tailwind + design tokens (status colors, fonts, shared tokens.css; Tailwind via @nuxtjs/tailwindcss) (verified 2026-12-02)
- [x] Supabase config (`supabase/config.toml`) (verified 2026-12-02)
- [x] Base tsconfig / lint / typecheck config (verified 2026-12-02: eslint flat config fixed for apps; `pnpm -r lint` 0 errors, `pnpm -r typecheck` PASS)
- [x] `scripts/regression_local.sh` working and documented (verified 2026-12-02: PASS portal, 12 E2E green)
- [x] `scripts/secret-scan.sh` working and documented (verified 2026-12-02: clean)
- [x] `.env*.example` files present; no real secrets tracked (verified 2026-12-02: app .env.local.example present; secret-scan clean on tracked files)

## Phase 2 — Supabase Auth & RLS (REQ §10.2, SHR-3/4, SEC)

- [ ] Schema migrations: users/roles, projects/threads, campaigns/payments, vault (applied and verified)
- [ ] Supabase auth integration in Nuxt apps (@nuxtjs/supabase/useAuth patterns)
- [ ] Edge Function: bank email webhook (PAY-3/PAY-4) deployed and verified
- [ ] Storage buckets + policies (slips, avatars, vault-attachments)
- [ ] RPC function `increment_campaign_counts` / related payment RPCs verified
- [ ] Auth composable + login/signup/confirm/username pages + auth middleware verified
- [!] Auth providers: Google, LINE Custom OIDC configured in Supabase dashboard (user action required)
- [ ] RLS verified via tests (positive/negative cases per table/policy)

## Phase 3 — Web 2 Projects/Tasks/Threads (REQ §10.3, W2-1/2)

- [ ] DB schema + RLS (Master Gate): projects, project_members, tasks, threads, thread_comments
- [ ] Projects/Tasks/Threads UI: list/create projects, project detail with tasks+threads list/create
- [ ] Master Gate enforcement verified via tests

## Phase 4 — Campaign CMS + Capacity (REQ §10.4, W2-3, CAP)

- [ ] campaigns schema + CMS UI + capacityMode
- [ ] server/RPC transactions for confirmed_count/active_hold_count verified

## Phase 5 — Web 1 Registration + Payment (REQ §10.5, W1-3..8, PAY)

- [ ] free event registration verified
- [ ] 10-min QR payment intent + countdown verified
- [ ] bank email → webhook → verified_auto verified
- [ ] exception slip flow + staff approval verified
- [ ] capacity hold expiry (pg_cron) verified

## Phase 6 — Web 1 Public Feed (REQ §10.6, W1-1/2)

- [ ] news + project_recap articles verified
- [ ] campaign cards + seat indicators verified

## Phase 7 — Web 3 Vault (REQ §10.7, W3-1..5)

- [ ] folders, items, permissions (Read/Update/Owner) verified
- [ ] password generator, TOTP verified
- [ ] audit log (immutable) verified

## Phase 8 — KeePass Import/Export (REQ §10.8, W3-6/7)

- [ ] .kdbx/.xml import with preview mapping verified
- [ ] export to .kdbx verified

## Phase 10 — Cloudflare Pages Deploy

- [ ] Pages projects created/configured: portal, hub, vault
- [ ] wrangler.jsonc for each app (nodejs_compat, pages_build_output_dir: dist)
- [ ] Deploy script: `scripts/deploy_production.sh` verified
- [ ] Deployed to production URLs verified
- [ ] Deploy script reads token from `~/.config/cloudflare/pages.env` (no manual export needed)
- [ ] Production E2E (Playwright) runs post-deploy and passes
- [!] Secrets set (SUPABASE_SERVICE_ROLE_KEY, NUXT_TURNSTILE_SECRET_KEY) via wrangler/Cloudflare (user action required)
- [!] Custom domains configured (user action required; *.pages.dev subdomain constraints noted)
- [ ] Cloudflare Access / Zero Trust posture verified

## Phase 11 — Nuxt 4 Cloudflare Pages Deploy Hardening

- [ ] Nitro preset cloudflare-pages verified
- [ ] wrangler/nodejs_compat compatibility verified
- [ ] Deploy to Cloudflare Pages verified (requires valid CLOUDFLARE_API_TOKEN)

## Regression Test Status

- [ ] `./scripts/regression_local.sh` PASS (portal)
- [ ] `./scripts/regression_local.sh` PASS (hub)
- [ ] `./scripts/regression_local.sh` PASS (vault)
- [ ] Typecheck PASS (all apps)
- [ ] Build PASS (all apps)
- [ ] E2E PASS (all apps, real E2E; no smoke in E2E/integration/API tests)
- [ ] Unit/integration/API tests PASS where applicable
- [ ] Secret scan PASS

## Blockers / Notes

- Supabase project: `https://yfirbvtbhddfdipnvpix.supabase.co` (ref `yfirbvtbhddfdipnvpix`). Do not store service-role/secret values in repo.
- Auth providers need configuration in Supabase dashboard (Google, LINE custom OIDC) — user action.
- Edge Function secrets pending (user): `SB_URL`, `SB_SERVICE_ROLE_KEY`, `WEBHOOK_SECRET`.
- Cloudflare Pages secrets pending per project (user): `SUPABASE_SERVICE_ROLE_KEY`, `NUXT_TURNSTILE_SECRET_KEY`.
- Cloudflare account `78bd83d9d23ac92194ace8186a898b94`; Pages projects `change-makers`, `hub-change-makers`, `vault-change-makers`.
- Production URLs: Portal `https://change-makers.pages.dev`, Hub `https://hub-change-makers.pages.dev`, Vault `https://vault-change-makers.pages.dev`.
- "No smoke in E2E and integration test (API test) absolutely" — enforced as DoD rule.
