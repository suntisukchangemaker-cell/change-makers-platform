# Decision Log — Change-Makers Platform

Chronological record of architectural/implementation decisions made during orchestration.

## 2026-12-01

### D-001: Requirement spec generated
- Created `REQUIREMENTS.md` from `.aistudio/.../implementation_plan.md`.
- Rationale: give AI agent a contract-style spec with IDs.

### D-002: jcode provider = Cloudflare Workers AI
- Account: suntisuk.changemaker@gmail.com (MCP OAuth added).
- Model: `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (llama-3.1 deprecated).
- Config: `~/.jcode/config.toml` profile `cloudflare-suntisuk`, auth=bearer, api_key_env=CLOUDFLARE_API_TOKEN, env file `~/.config/jcode/cloudflare-suntisuk.env`.
- Verified: `jcode run "READY"` succeeded.

### D-003: Existing React/Vite app is reference only
- Repo currently contains `react-example` (Vite + React 19) "CivicHub Unified Platform".
- Nuxt 4 monorepo will be scaffolded in a new top-level `platform/` directory (or replace) — decision TBD with user.
- Reusable assets to extract: `src/lib`, `src/types.ts`, `src/components`, `DRAFT_firestore.rules`, `firestore.rules`, `security_spec.md`, `firebase-applet-config.json`.

### D-005: Scaffold location = replace root
- Moved legacy React/Vite app to `legacy/`.
- Scaffolded Nuxt 4 monorepo at repo root.
- Rationale: clean root, aligns with REQUIREMENTS.md target layout.

### D-006: Practices adapted from s-social
- TEST_WORKFLOW, ENVIRONMENT, AGENTS, secret-scan, .gitlab-ci adapted.
- Firebase instead of Supabase; monorepo (apps/*, packages/*) instead of single mobile-web.

### D-007: jcode provider model
- Use `@cf/meta/llama-4-scout-17b-16e-instruct` (supports content array, compatible with jcode).

### D-008: Backend = Supabase (switch from Firebase)
- User requested Supabase: https://yfirbvtbhddfdipnvpix.supabase.co
- Schema migrations applied via MCP: users/roles, projects/threads, campaigns/payments, vault.
- RLS policies included in migrations.
- Monorepo uses @nuxtjs/supabase.
- REQUIREMENTS.md rewritten for Supabase.
