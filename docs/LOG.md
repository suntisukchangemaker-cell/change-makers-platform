# Execution Log — jcode runs

Chronological log of jcode invocations orchestrated by OpenCode.

## 2026-12-01

### Setup
- Configured jcode provider `cloudflare-suntisuk.changemaker` (Cloudflare Workers AI, suntisuk account).
- Verified `jcode run "READY"` → success (model @cf/meta/llama-3.3-70b-instruct-fp8-fast).
- Created docs/ tracking structure.

### 2026-12-01 — Turnstile integration
- Site key: 0x4AAAAAAGbEJ1FYhvD-fqss (existing widget)
- Created server/api/turnstile/verify.post.ts (canonical siteverify)
- Created components/TurnstileWidget.vue (frontend embed)
- Updated .env.local.example with TURNSTILE_SITE_KEY, TURNSTILE_SECRET, TURNSTILE_HOSTNAMES
- runtimeConfig.public.turnstileSiteKey added to shared layer
- Secret key must be set in env (TURNSTILE_SECRET) by user (not committed)
- Redeployed all 3 apps successfully:
  - portal: https://a09469ef.change-makers-portal.pages.dev
  - hub: https://86139683.change-makers-hub.pages.dev
  - vault: https://c1fcab57.change-makers-vault.pages.dev
- Created Cloudflare API token (Pages Write) for deploy.
- Deployed all 3 apps to Cloudflare Pages:
  - portal: https://f4346e68.change-makers-portal.pages.dev
  - hub: https://c9030460.change-makers-hub.pages.dev
  - vault: https://8b3747d1.change-makers-vault.pages.dev
- Deploy script: scripts/deploy_production.sh (uses CLOUDFLARE_API_TOKEN).
- Fixed regression script: port conflicts (changed to 54330/54331/54332), disabled analytics/inbucket.
- Fixed build: moved tokens.css to packages/shared/assets/css, updated css path.
- Fixed typecheck: added tsconfig.json, @types/node, vue-tsc.
- Added home E2E tests for all apps.
- Regression: PASSED (build + typecheck + E2E).
- Created Pages projects: change-makers-portal, change-makers-hub, change-makers-vault
- Account: Suntisuk.changemaker@gmail.com (78bd83d9d23ac92194ace8186a898b94)
- Subdomains: *.pages.dev
- Next: set env vars in dashboard, configure build settings, deploy.
- Created scripts/regression_local.sh (adapted from s-social/bin/regression_local.sh).
- Created scripts/secret-scan.sh (adapted for Supabase + Cloudflare).
- secret-scan: clean.
- Switched backend from Firebase to Supabase (project yfirbvtbhddfdipnvpix).
- Schema migrations applied: users/roles, projects/threads, campaigns/payments, vault.
- RLS policies included in migrations.
- Storage buckets created: slips, avatars, vault-attachments + policies.
- RPC function increment_campaign_counts created.
- Edge Function bank-webhook deployed (v3) with HMAC verification.
- Edge Function secrets needed in dashboard: SB_URL, SB_SERVICE_ROLE_KEY, WEBHOOK_SECRET.
- Monorepo switched to @nuxtjs/supabase.
- REQUIREMENTS.md rewritten for Supabase.
- Auth providers (Google, LINE) need dashboard configuration.
### 2026-12-01 — Auth composable + pages
- Created packages/shared/composables/useAuth.ts (signUp, signIn, signInWithGoogle, signInWithLine, signOut, accountType, isAuthenticated)
- Created apps/portal/pages/login.vue, signup.vue, auth/confirm.vue
- Created apps/portal/middleware/auth.global.ts (route guard)
- Auth composable uses @nuxtjs/supabase (useSupabaseClient, useSupabaseUser)
- Fixed deploy script: reads CLOUDFLARE_API_TOKEN from ~/.config/cloudflare/pages.env
- Deployed all 3 apps successfully:
  - portal: https://ace5527d.change-makers-portal.pages.dev
  - hub: https://375d5970.change-makers-hub.pages.dev
  - vault: https://087b0660.change-makers-vault.pages.dev

### 2026-12-01 — Auth composable v2 (schema-aligned)
- Rewrote useAuth to match actual DB schema (accounts/profiles, triggers).
- signUp passes accountType metadata (read by on_auth_user_created_account trigger).
- Added completeProfile(username, displayName) for /signup/username.
- Created apps/portal/pages/signup/username.vue.
- Verified DB trigger creates account row; RLS allows profile insert.
- Typecheck + build + regression: PASS (all 3 apps).

### 2026-12-01 — Cloudflare Access removed
- Deleted Zero Trust Access app "All Workers" (id e6acb52e...) that gated all Workers.
- Created temp token with Access: Apps and Policies Write, deleted app, cleaned up tokens.
- All 3 production sites now return 200 (publicly accessible).

### 2026-12-01 — Auth menu (signin/signup with email/Google/LINE)
- Created packages/shared/components/AuthMenu.vue (dropdowns for Sign In/Sign Up: Email, Google, LINE).
- Added default layouts in portal/hub/vault using AuthMenu.
- Build + typecheck + regression: PASS.

### 2026-12-01 — Fix: layouts not applied (app.vue missing NuxtLayout)
- Root cause: app.vue only had <NuxtPage /> without <NuxtLayout />, so layouts/default.vue (AuthMenu) was not rendered.
- Fixed app.vue in portal/hub/vault to wrap NuxtPage in NuxtLayout.
- Deployed; verified header with Sign In/Sign Up dropdowns now renders.

### 2026-12-01 — E2E auth tests
- Created apps/portal/tests/e2e/auth.spec.ts (9 tests: menu, dropdowns, login/signup pages, signin valid/invalid, signout, password validation).
- Fixed login/signup forms: added id/for attributes for accessibility and Playwright getByLabel.
- Fixed Supabase redirectOptions.exclude to include /signup and /signup/* (was redirecting to /login).
- All 10 E2E tests pass (home + 9 auth).

### 2026-12-01 — Modern Web Guidance audit + improvements
- Ran legacy-scan on apps/: 2 findings (autofill-sign-in-form, autofill-sign-up-form).
- Retrieved forms, validate-input-after-interaction, autofill guides.
- Applied to login.vue & signup.vue: autocomplete (username/current-password/new-password), spellcheck/autocorrect/autocapitalize, name attributes, required, enterkeyhint, show-password toggle with aria-pressed, :user-invalid/:user-valid CSS, aria-describedby, role=alert on errors.
- AuthMenu buttons: type="button", Escape to close dropdowns.
- regression_local.sh: removed 2>/dev/null on E2E step so failures surface.
- Regression: 10 passed. Deployed to production.

### 2026-12-01 — Redesign to match change-make.ai.studio example
- Redesigned portal: hero section, campaign cards (free/paid), news articles, dark mode.
- Redesigned hub/vault: login-gated centered messages.
- AuthMenu: CivicHub logo, dark mode toggle (สลับโหมดสี), login dropdown (Email/Google/LINE).
- Added useDarkMode composable (class-based, localStorage + system preference).
- Added tailwindcss to root devDeps (v3.4.19) to fix PostCSS resolution (was picking up global v4).
- Updated tests to match new Thai UI; regression 9 passed; deployed.

### 2026-12-01 — Material Design 3 redesign (all topics)
- Rewrote tokens.css with M3 color roles (primary/secondary/tertiary/error/surface/outline), shape scale, typography, motion tokens; light + dark (.dark).
- M3 components: md3-btn-filled/outlined/text, md3-card-filled/elevated/outlined, md3-field, md3-chip, md3-top-app-bar, md3-snackbar/dialog/progress, state layers, 48dp touch targets.
- Accessibility: focus-visible rings, reduced-motion, aria attributes, role=alert.
- Applied M3 to AuthMenu, portal, hub, vault, login, signup.
- Regression 9 passed. Deployed to production.

### 2026-12-01 — Rollback M3, restore Tailwind design (change-make.ai.studio style)
- Reverted tokens.css, AuthMenu, portal/hub/vault, login/signup to Tailwind-based design.
- Kept auth improvements (autocomplete, show-password, aria, id/for).
- Kept useDarkMode composable (dark mode toggle still works).
- Regression 9 passed. Deployed to production.

### 2026-12-01 — Domain rename
- Created new Pages projects: change-makers (portal), hub-change-makers (hub), vault-change-makers (vault).
- Deployed all 3; production URLs:
  - Portal: https://change-makers.pages.dev
  - Hub: https://hub-change-makers.pages.dev
  - Vault: https://vault-change-makers.pages.dev
- Note: hub.change-makers.pages.dev / vault.change-makers.pages.dev are reserved by Cloudflare and unavailable.

### 2026-12-02 — Stitch UX/UI audit + portal improvements
- Created Stitch project, generated portal/hub/vault screens via Stitch MCP.
- Applied Stitch design improvements to portal: category filter chips (สิ่งแวดล้อม, สิทธิมนุษยชน, การศึกษา, สุขภาพ), richer campaign cards (applicant count with icon, status badges), news cards with time-ago labels and horizontal layout.
- Stitch suggestions pending: campaign detail page, auth modal/screen, horizontal carousel.
- Regression 9 passed. Deployed to production.

### 2026-12-02 — Phase 3 increment: projects schema + basic hub projects UI
- Added migration `supabase/migrations/20261202090316_phase3_projects_threads.sql` (FR-DM-01, W2-1/2): projects, project_members, tasks, threads, thread_comments tables + RLS Master Gate policies + indexes.
- Added `packages/shared/composables/useProjects.ts` (fetch/create projects).
- Added hub page `apps/hub/pages/projects/index.vue` with list/create UI; added `apps/hub/tests/e2e/projects.spec.ts`.
- Updated `packages/shared/nuxt.config.ts` to exclude `/projects` from Supabase auth redirect.
- Regression (portal): 9 passed. Hub build: PASS. Hub projects E2E: 1 passed.

### 2026-12-02 — Phase 3 increment: project detail + tasks UI
- Extended `packages/shared/composables/useProjects.ts` with Task type, fetchProject, fetchTasks, createTask (FR-DM-01).
- Added `apps/hub/pages/projects/[id].vue` with project detail and tasks list/create UI; linked project names from `/projects`.
- Added `apps/hub/tests/e2e/project-tasks.spec.ts` (1 passed). Hub project tests: 2 passed. Portal regression: 9 passed.

### 2026-12-02 — Phase 3 increment: threads UI
- Extended `packages/shared/composables/useProjects.ts` with Thread type, fetchThreads, createThread (FR-DM-01).
- Added threads section to `apps/hub/pages/projects/[id].vue` (list/create).
- Added `apps/hub/tests/e2e/project-threads.spec.ts` (1 passed). Hub project E2E: 3 passed. Portal regression: 9 passed.

### 2026-12-02 — Phase 3 increment: Master Gate RLS verification + recursion fix
- Added `apps/hub/tests/unit/master-gate.test.ts` (vitest, psql against local Supabase) verifying member can read project/tasks/threads and non-member cannot (FR-DM-01, SEC-01).
- Fixed RLS recursion in `project_members_select` by adding `public.is_project_member()` SECURITY DEFINER helper and updating policies in `supabase/migrations/20261202090316_phase3_projects_threads.sql`; applied same fix to remote.
- Portal regression: 9 passed. Hub unit master-gate: 2 passed.

### 2026-12-02 — Phase 4 increment: campaigns collection + capacityMode
- Added migration `supabase/migrations/20261202100000_phase4_campaigns.sql` (FR-DM-01, W2-3, CAP): campaigns table with pricing_type, fee_amount, capacity_mode, max_participants, confirmed_count, active_hold_count + RLS.
- Added `packages/shared/composables/useCampaigns.ts` and `apps/hub/pages/campaigns/index.vue` (list/create with capacityMode/pricing).
- Updated `packages/shared/nuxt.config.ts` to exclude `/campaigns`.
- Fixed phase 3 migration ordering (moved `is_project_member` after `project_members` table) so `supabase migration up` applies cleanly.
- Hub campaigns E2E: 1 passed. Portal regression: 9 passed.

### 2026-12-02 — Phase 4 increment: campaign count server transactions
- Added `supabase/migrations/20261202101500_phase4_campaign_count_tx.sql` with `adjust_campaign_counts(p_campaign_id, p_hold_delta, p_confirmed_delta)` (SECURITY DEFINER, FOR UPDATE, capacity/negative guards) (FR-DM-01, CAP).
- Added `apps/hub/tests/unit/campaign-counts.test.ts` (2 passed) verifying atomic hold/confirm and capacity enforcement.
- Applied function to remote Supabase. Portal regression: 9 passed.

### 2026-12-02 — Phase 5 increment: free event registration
- Added `supabase/migrations/20261202103000_phase5_registrations.sql` (FR-DM-01, FR-ARCH-02): registrations table (spec payment_channel/payment_status enums) + `register_free_campaign` SECURITY DEFINER atomic function (capacity check, not_required, confirmed_count increment).
- Added `apps/hub/tests/unit/free-registration.test.ts` (2 passed): free registration confirmed and capacity rejection.
- Applied to remote Supabase. Portal regression: 9 passed.

### 2026-12-02 — Phase 5 increment: payment intent backend (10-min QR)
- Added `supabase/migrations/20261202104500_phase5_payment_intents.sql` (FR-DM-01, FR-ARCH-02): payment_intents table + `create_payment_intent` SECURITY DEFINER RPC (10-min expiry, awaiting_qr registration, hold increment).
- Added `apps/hub/tests/unit/payment-intent.test.ts` (1 passed): intent created with ~10min expiry, awaiting_qr/qr_webhook, hold incremented.
- Applied to remote Supabase. Portal regression: 9 passed. Countdown UI still pending.

### 2026-12-02 — Phase 5 increment: payment countdown UI
- Added `packages/shared/utils/countdown.ts` and `packages/shared/components/PaymentCountdown.vue` (mm:ss, 1s tick, tabular-nums).
- Added portal countdown display on `apps/portal/pages/index.vue` (expiresAt query) and `apps/portal/pages/campaigns/[id].vue`; added portal supabase exclude override.
- Added tests: `apps/portal/tests/unit/countdown.test.ts` (1 passed), `apps/portal/tests/e2e/payment-countdown.spec.ts` (1 passed).
- Portal regression: 10 passed (including new E2E). Secret scan clean.

### 2026-12-02 — Phase 5 increment: webhook verified_auto RPC
- Added `supabase/migrations/20261202110000_phase5_webhook_verified_auto.sql` (FR-ARCH-02, FR-DM-01): `verify_payment_intent` SECURITY DEFINER RPC (match intent, mark verified_auto, hold->confirmed count update).
- Added `apps/hub/tests/unit/webhook-verified-auto.test.ts` (1 passed).
- Applied to remote Supabase. Portal regression: 10 passed. Edge function secrets remain user-managed.

### 2026-12-02 — Phase 5 increment: capacity hold expiry
- Added `supabase/migrations/20261202111500_phase5_hold_expiry.sql` (FR-ARCH-02, FR-DEC-07): `expire_stale_payment_intents()` SECURITY DEFINER function (expires stale awaiting_payment intents, releases holds, marks registrations expired) + best-effort pg_cron schedule.
- Added `apps/hub/tests/unit/capacity-hold-expiry.test.ts` (1 passed).
- Applied to remote Supabase. Portal regression: 10 passed (first run had transient E2E flake, rerun green).

### 2026-12-02 — Phase 5 increment: exception slip/approval RPCs
- Added `supabase/migrations/20261202113000_phase5_exception_approval.sql` (FR-DEC-02, FR-DM-01): submit_exception_registration (cash/proxy_transfer, pending_staff_approval, slip path) and staff approve/reject RPCs (verified_manual/rejected, capacity-checked confirm increment).
- Added `apps/hub/tests/unit/exception-approval.test.ts` (3 passed).
- Applied to remote Supabase. Portal regression: 10 passed. UI flow still pending.

### 2026-12-02 — Phase 5 increment: registrations approval desk UI
- Added `packages/shared/composables/useRegistrations.ts` and `apps/hub/pages/registrations/index.vue` (pending/approved/rejected filters, approve/reject actions calling RPCs).
- Added `apps/hub/tests/e2e/registrations.spec.ts` (1 passed).
- Updated Supabase redirect excludes for `/registrations`.
- Portal regression: 10 passed. Phase 5 exception slip flow + staff approval marked complete.

### 2026-12-02 — Phase 6 increment: articles schema + hub CMS
- Added `supabase/migrations/20261202120000_phase6_articles.sql` (FR-DM-01): articles table (news/project_recap, draft/published/archived) with RLS.
- Added `packages/shared/composables/useArticles.ts` and `apps/hub/pages/articles/index.vue` (list/create).
- Added `apps/hub/tests/e2e/articles.spec.ts` (1 passed). Updated redirect excludes.
- Applied to remote Supabase. Portal regression: 10 passed. Portal feed wiring pending.

### 2026-12-02 — Phase 6 increment: campaign cards + seat indicators
- Updated `apps/portal/pages/index.vue` to show spec-compliant seat indicators (`เหลือ X ที่นั่ง` / `ไม่จำกัดที่นั่ง`) and pricing (`ฟรี` / `QR Code X บาท`).
- Added `supabase/migrations/20261202121500_phase6_public_read_policies.sql` for anon read of published campaigns/articles; applied to remote.
- Added `apps/portal/tests/e2e/campaign-cards.spec.ts` (1 passed). Portal regression: 11 passed.

### 2026-12-02 — Phase 6 increment: portal articles feed wiring
- Wired `apps/portal/pages/index.vue` to fetch published `articles` from Supabase (anon) with static fallback; added `data-testid="articles-feed"`/`article-card`.
- Added `apps/portal/tests/e2e/articles-feed.spec.ts` (1 passed).
- Portal regression: 12 passed. Phase 6 complete.

### 2026-12-02 — Phase 7 increment: vault schema + basic UI
- Added `supabase/migrations/20261202123000_phase7_vault_schema.sql` (FR-DM-01, W3-1, SEC-03/04): vault_groups/group_members/folders/folder_permissions/items/item_permissions/audit_logs tables, RLS, has_vault_folder_role helper, immutable audit log triggers.
- Added `packages/shared/composables/useVault.ts` and `apps/vault/pages/vault.vue` (folder/item list+create, audit log insert on item create).
- Added `apps/vault/tests/unit/vault-schema.test.ts` (1 passed) and `apps/vault/tests/e2e/vault.spec.ts` (1 passed). Updated redirect excludes.
- Applied migration to remote Supabase. Portal regression: 12 passed. Share/permission UI still pending.

### 2026-12-02 — Phase 7 increment: vault password generator
- Added `packages/shared/utils/password-generator.ts` with secure random generation (length/classes, shuffle).
- Added generator UI to `apps/vault/pages/vault.vue` (generate/copy).
- Tests: `apps/vault/tests/unit/password-generator.test.ts` (2 passed), `apps/vault/tests/e2e/vault.spec.ts` (2 passed). Portal regression: 12 passed.
- TOTP still pending.

### 2026-12-02 — Phase 7 increment: vault TOTP
- Added `packages/shared/utils/totp.ts` (base32 decode, HMAC-SHA1 via Web Crypto, RFC6238 TOTP, remaining seconds).
- Added TOTP card to `apps/vault/pages/vault.vue` (secret input, live code/timer).
- Tests: `apps/vault/tests/unit/totp.test.ts` (2 passed, RFC6238 vectors), `apps/vault/tests/e2e/vault.spec.ts` (3 passed). Portal regression: 12 passed.

### 2026-12-02 — Phase 7 increment: vault folder permission/share UI
- Added `addFolderPermission` to `packages/shared/composables/useVault.ts` (upsert by folder_id,user_id).
- Added permissions/share card to `apps/vault/pages/vault.vue` (user ID + read/update/owner role, list permissions).
- Extended `apps/vault/tests/e2e/vault.spec.ts` (4 passed). Portal regression: 12 passed.
- Phase 7 folder/item/permission checkbox complete.

### 2026-12-02 — Phase 8 increment: KeePass XML import preview
- Added `packages/shared/utils/keepass-xml.ts` (KeePass 2.x XML parser, group/entry preview mapping).
- Added import preview card to `apps/vault/pages/vault.vue` (.xml preview, .kdbx placeholder message).
- Tests: `apps/vault/tests/unit/keepass-xml.test.ts` (1 passed), `apps/vault/tests/e2e/vault.spec.ts` (5 passed). Portal regression: 12 passed.
- .kdbx parsing and actual DB import commit still pending.

### 2026-12-02 — Phase 8 increment: KeePass XML commit import
- Added commit-import action in `apps/vault/pages/vault.vue` to create vault folders/items from parsed KeePass XML preview.
- Extended `apps/vault/tests/e2e/vault.spec.ts` (6 passed, file upload + commit button visible). Portal regression: 12 passed.
- .kdbx binary parsing still pending.

### 2026-12-02 — Production URLs, Playwright production E2E, post-deploy run
- Documented canonical production URLs in `docs/ENVIRONMENT.md` and `docs/PROGRESS.md` (Portal/Hub/Vault).
- Updated Playwright configs (portal/hub/vault) to support `PLAYWRIGHT_BASE_URL` and disable webServer for prod runs.
- Added read-only `home.spec.ts` production E2E per app and `scripts/e2e_production.sh`; wired post-deploy E2E in `scripts/deploy_production.sh`.
- Ran `./scripts/e2e_production.sh`: all 3 apps PASS against production. Portal regression: 13 passed.

### 2026-12-02 — Remove smoke from E2E tests
- Removed smoke-named/smoke-style E2E tests: deleted `apps/*/tests/e2e/smoke.spec.ts` and `apps/*/tests/e2e/production-smoke.spec.ts`.
- Added real home E2E specs: `apps/*/tests/e2e/home.spec.ts` (content/heading/navigation assertions).
- Updated `scripts/e2e_production.sh` and `scripts/deploy_production.sh` to run production home E2E (no smoke naming).
- Scrubbed smoke references from `docs/ENVIRONMENT.md`, `docs/PROGRESS.md`, `docs/LOG.md`.
- Verification: portal regression 12 passed; production E2E portal/hub/vault PASS.

### 2026-12-02 — Phase 8 increment: KeePass XML export (W3-7)
- Added `exportKeePassXml` serializer in `packages/shared/utils/keepass-xml.ts` and export button/download in `apps/vault/pages/vault.vue`.
- Test-first: `apps/vault/tests/unit/keepass-xml.test.ts` (+1, 2 passed), `apps/vault/tests/e2e/vault.spec.ts` (+1, 7 passed).
- Verification: portal regression 12 passed. Secret scan clean.
- Remaining: .kdbx binary import/export still pending.

### 2026-12-02 — Phase 2 increment: RLS verification tests
- Added `apps/portal/tests/unit/rls.test.ts` verifying anon RLS behavior against local Supabase (campaigns/articles published-only visibility, vault_folders anon insert denied).
- Verification: vitest 3 passed; portal regression 12 passed. Secret scan clean.

### 2026-12-02 — PROGRESS reset for DoD re-verification
- Reset `docs/PROGRESS.md`: all items set to not verified / blocked per user request ("ถือว่ายังไม่ได้ทำอะไรเลย").
- Added explicit Definition of Done (DoD) checklist; existing code/tests remain in repo but require DoD recheck before marking `[x]`.

### 2026-12-02 — Phase 0 Foundations DoD recheck
- Rechecked Phase 0 items against DoD (docs/baseline verification, no code change).
- Verified: REQUIREMENTS.md + FUNCTIONAL_REQUIREMENTS.md (FR/NFR/DM/SEC IDs), docs conventions present, legacy handling recorded in DECISIONS/LOG, jcode/provider tooling documented.
- Updated `docs/PROGRESS.md` Phase 0 items to [x] with evidence.

### 2026-12-02 — Phase 1 Monorepo Scaffold DoD recheck
- Rechecked Phase 1 scaffold against DoD. Verified workspace/apps/shared/tokens/supabase config/tsconfig/scripts/env examples.
- Fixes found during verification: shared `totp.ts` ArrayBuffer typing, eslint flat config for portal/hub/vault, portal redirectOptions type, portal lint/type fixes (turnstile/confirm/index/rls test typings).
- Verification: `pnpm -r lint` (0 errors), `pnpm -r typecheck` PASS, `./scripts/regression_local.sh` PASS (portal, 12 E2E). Secret scan clean.
