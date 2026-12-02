# Environment & deployment — Change-Makers Platform

Supabase (Postgres/Auth/Storage) + Nuxt 4 monorepo + Cloudflare Workers.

## Secrets policy

- Real secrets **never** go in git. `bash scripts/secret-scan.sh` enforces this on tracked files (also a CI job).
- Templates (`*.example`) are committed; real env files are git-ignored.
- Production secrets stay in Supabase/Cloudflare secret stores or CI secret store.

## Environment matrix

| | Local development/regression | Staging | Production |
| :-- | :-- | :-- | :-- |
| App URL | `http://localhost:3000` (portal/hub/vault) | staging URL | see Production URLs below |
| Supabase | Local `:54321` (demo keys) | staging Supabase project | production project (`yfirbvtbhddfdipnvpix`) |
| Turnstile | test keys + local mock | testing keys | real keys |
| Start/run | `pnpm dev:portal` + `supabase start` | deploy staging | deploy production |
| E2E scope | full suite | `@staging` smoke | read-only smoke/prod E2E |

## Production URLs

| App | Cloudflare Pages project | Production URL |
| :-- | :-- | :-- |
| Portal (Web 1) | `change-makers` | https://change-makers.pages.dev |
| Hub (Web 2) | `hub-change-makers` | https://hub-change-makers.pages.dev |
| Vault (Web 3) | `vault-change-makers` | https://vault-change-makers.pages.dev |

Deploy: `./scripts/deploy_production.sh [portal|hub|vault|all]`

Post-deploy E2E (read-only smoke against production):
```bash
./scripts/e2e_production.sh
```

## Env files (single responsibility)

| File (git-ignored) | Holds | Read by |
| :-- | :-- | :-- |
| `apps/*/.env.local` | local Supabase URL/anon key, Turnstile test keys | Nuxt dev, tests |
| repo-root `.env` | Supabase CLI secrets (DB password, service role) | Supabase CLI |
| `.env.staging` | staging Supabase URL/anon/DB password | staging deploy |
| `.env.production` | production build values (public only) | build/deploy scripts |

## Runtime config names

| Env var | Nuxt runtime config | Scope |
| :-- | :-- | :-- |
| `SUPABASE_URL` | `public.supabaseUrl` | public |
| `SUPABASE_KEY` | `public.supabaseKey` | public |
| `SUPABASE_SERVICE_ROLE_KEY` | `supabaseServiceRoleKey` | server-only |
| `NUXT_PUBLIC_TURNSTILE_SITE_KEY` | `public.turnstileSiteKey` | public |
| `NUXT_TURNSTILE_SECRET_KEY` | `turnstileSecretKey` | server-only |

## Local Supabase

```bash
# from repo root
supabase start          # boots local stack (Docker)
supabase status -o env  # prints URL + keys
supabase stop
```

Copy `apps/*/.env.local.example` to `apps/*/.env.local` and fill local keys.

## Auth redirects

OAuth and email confirm links return to `/auth/confirm`. Configure Supabase Auth URL Configuration per environment.

## Verification

```bash
# from app dir
node scripts/check-supabase.mjs   # auth health + client + select 1
```