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
- Added smoke E2E tests for all apps.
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
