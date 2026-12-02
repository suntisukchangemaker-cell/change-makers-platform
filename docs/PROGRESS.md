# Progress Tracker — Change-Makers Platform

Mapped to `REQUIREMENTS.md` §10 implementation order and §3/§4 requirements.

Last updated: 2026-12-02

## Status Legend

- `[ ]` not started
- `[~]` in progress
- `[x]` done
- `[!]` blocked

## Phase 0 — Foundations

- [x] REQUIREMENTS.md generated from implementation_plan.md (Supabase version)
- [x] docs/ folder created (PROGRESS, DECISIONS, LOG, RUNBOOK, TEST_WORKFLOW, ENVIRONMENT, AGENTS)
- [x] jcode provider configured (Cloudflare Workers AI, suntisuk account)
- [x] legacy React app moved to legacy/

## Phase 1 — Monorepo Scaffold (REQ §10.1)

- [x] pnpm workspace root + `pnpm-workspace.yaml`
- [x] `apps/portal` (Web 1), `apps/hub` (Web 2), `apps/vault` (Web 3) Nuxt 4 apps
- [x] `packages/shared` Nuxt layer (design tokens, fonts, Supabase client)
- [x] Tailwind + design tokens (Civic Indigo, status colors, fonts)
- [x] Supabase config (`supabase/config.toml`)
- [x] Base tsconfig
- [x] scripts/regression_local.sh created (adapted from s-social)
- [x] scripts/secret-scan.sh created (adapted for Supabase + Cloudflare)
- [x] docs practices (TEST_WORKFLOW, ENVIRONMENT, AGENTS) adapted from s-social
- [x] .env.local.example for all apps

## Phase 2 — Supabase Auth & RLS (REQ §10.2, SHR-3/4, SEC)

- [x] Schema migrations: users/roles, projects/threads, campaigns/payments, vault (applied to yfirbvtbhddfdipnvpix)
- [x] Monorepo switched to @nuxtjs/supabase
- [x] Edge Function: bank email webhook (PAY-3/PAY-4) deployed (bank-webhook, v3)
- [x] Storage buckets + policies (slips, avatars, vault-attachments)
- [x] RPC function increment_campaign_counts created
- [x] Auth composable (useAuth) + login/signup/confirm/username pages + auth middleware
- [ ] Auth providers: Google, LINE Custom OIDC (configure in Supabase dashboard)
- [x] RLS verified via tests (portal unit RLS checks: campaigns/articles published-only, vault_folders anon insert denied)

## Phase 3 — Web 2 Projects/Tasks/Threads (REQ §10.3, W2-1/2)

- [x] DB schema + RLS (Master Gate): projects, project_members, tasks, threads, thread_comments (migration 20261202090316)
- [x] Projects/Tasks/Threads UI: list/create projects, project detail with tasks+threads list/create (hub /projects, /projects/[id], useProjects)
- [x] Master Gate enforcement verified via tests (vitest + psql RLS check; fixed project_members policy recursion via is_project_member SECURITY DEFINER)

## Phase 4 — Campaign CMS + Capacity (REQ §10.4, W2-3, CAP)

- [x] campaigns collection + capacityMode (migration 20261202100000, hub /campaigns, useCampaigns)
- [x] server transactions for confirmed_count/active_hold_count (adjust_campaign_counts RPC, migration 20261202101500)

## Phase 5 — Web 1 Registration + Payment (REQ §10.5, W1-3..8, PAY)

- [x] free event registration (registrations table + register_free_campaign RPC, migration 20261202103000)
- [x] 10-min QR payment intent + countdown (backend RPC/migration 20261202104500 + PaymentCountdown UI + portal E2E)
- [x] bank email → webhook → verified_auto (verify_payment_intent RPC, migration 20261202110000; edge function deployed, secrets user-managed)
- [x] exception slip flow + staff approval (DB/RPC migration 20261202113000 + hub /registrations approval desk)
- [x] capacity hold expiry (pg_cron) (expire_stale_payment_intents function + best-effort cron schedule, migration 20261202111500)

## Phase 6 — Web 1 Public Feed (REQ §10.6, W1-1/2)

- [x] news + project_recap articles (articles table migration 20261202120000 + hub /articles CMS + portal published feed wiring)
- [x] campaign cards + seat indicators (portal spec-format seat/price display + anon read policies for published campaigns/articles)

## Phase 7 — Web 3 Vault (REQ §10.7, W3-1..5)

- [x] folders, items, permissions (Read/Update/Owner) (schema+RLS migration 20261202123000, useVault composable, vault /vault page, folder permission share UI)
- [x] password generator, TOTP (password generator + TOTP util/UI in vault)
- [x] audit log (immutable) (vault_audit_logs table + immutability triggers, migration 20261202123000)

## Phase 8 — KeePass Import/Export (REQ §10.8, W3-6/7)

- [~] .kdbx/.xml import with preview mapping (KeePass XML parser + preview + DB commit import done; .kdbx parsing pending)
- [~] export to .kdbx (KeePass XML export download done; .kdbx binary export pending)

## Phase 10 — Cloudflare Pages Deploy

- [x] Pages projects created: change-makers-portal, change-makers-hub, change-makers-vault
- [x] wrangler.jsonc for each app (nodejs_compat, pages_build_output_dir: dist)
- [x] Deploy script: scripts/deploy_production.sh
- [x] Deployed to production:
  - Portal: https://change-makers.pages.dev
  - Hub: https://hub-change-makers.pages.dev
  - Vault: https://vault-change-makers.pages.dev
- [x] Deploy script reads token from ~/.config/cloudflare/pages.env (no manual export needed)
- [x] Production E2E (Playwright) added; deploy script runs post-deploy E2E (`scripts/e2e_production.sh`)
- [ ] Set secrets (SUPABASE_SERVICE_ROLE_KEY, NUXT_TURNSTILE_SECRET_KEY) via wrangler
- [x] Cloudflare Access removed (All Workers app deleted)
- [ ] Custom domains (optional)

## Blockers / Notes

- jcode cannot write files in this environment (sandboxed) → scaffolded manually via OpenCode.
- Supabase project: https://yfirbvtbhddfdipnvpix.supabase.co (ref: yfirbvtbhddfdipnvpix)
- Auth providers need configuration in Supabase dashboard (Google, LINE custom OIDC).
- jcode provider: Cloudflare Workers AI (suntisuk account), model `@cf/meta/llama-4-scout-17b-16e-instruct`.
## Phase 11 — Nuxt 4 Cloudflare Pages Deploy

- [x] legacy/ removed
- [x] Nitro preset changed to cloudflare-pages
- [x] wrangler.jsonc updated with nodejs_compat + pages_build_output_dir
- [ ] Deploy to Cloudflare Pages (requires CLOUDFLARE_API_TOKEN)

## Regression Test Status

- [x] ./scripts/regression_local.sh: PASSED (portal, hub, vault)
- [x] Build: SUCCESS (Nuxt cloudflare-pages)
- [x] Typecheck: PASSED
- [x] E2E: 1 home E2E test passed (per app)
- [x] Unit tests: passWithNoTests

## Regression Test Status (final)

- [x] ./scripts/regression_local.sh: PASSED (portal)
- [x] Supabase local: running (port 54330/54331/54332, postgrest excluded)
- [x] Build: SUCCESS (Nuxt cloudflare-pages)
- [x] Typecheck: PASSED
- [x] E2E: 1 home E2E test passed
- [x] Unit tests: passWithNoTests
- [x] Deploy: SUCCESS (all 3 apps on Cloudflare Pages)
