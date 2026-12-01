# Runbook — Change-Makers Platform

## jcode orchestration

- Provider: Cloudflare Workers AI (suntisuk account), model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Run a task: `export CLOUDFLARE_API_TOKEN=... && jcode run "<task prompt>"`.
- Always export the token env var before invoking jcode (not stored in shell by default).

## Verify jcode health

```bash
export CLOUDFLARE_API_TOKEN=<your-cloudflare-workers-ai-token>
jcode run "Reply with exactly: READY"
```

## Progress tracking

- Update `docs/PROGRESS.md` checkboxes after each completed slice.
- Append to `docs/LOG.md` after each jcode run (prompt + outcome + files changed).
- Append to `docs/DECISIONS.md` for any architectural choice.

## Repo layout (target)

```
change-makers-platform/
├── REQUIREMENTS.md
├── docs/
├── platform/            # Nuxt 4 monorepo (to be scaffolded)
│   ├── apps/portal
│   ├── apps/hub
│   ├── apps/vault
│   └── packages/shared
├── (legacy react-example files retained as reference)
```