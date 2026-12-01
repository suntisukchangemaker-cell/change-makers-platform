#!/usr/bin/env bash
#
# secret-scan.sh – fail if probable SECRET VALUES appear in TRACKED files.
#
# Adapted from s-social/scripts/secret-scan.sh for Firebase + Cloudflare.
# Uses `git grep`, so git-ignored local files (.env, .dev.vars.*) are never
# scanned — only what would actually be committed.
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

MODE="${1:---worktree}"

read -r -d '' PATTERNS <<'PATEOF' || true
Google OAuth client secret	GOCSPX-[A-Za-z0-9_-]{10,}
Firebase service account private key	"private_key":\s*"-----BEGIN
Firebase API key (server)	FIREBASE_SERVICE_ACCOUNT=\s*\S{20,}
Cloudflare API token with value	CLOUDFLARE_API_TOKEN=\s*["']?[A-Za-z0-9_-]{20,}
Supabase secret key	sb_secret_[A-Za-z0-9_-]{16,}
Supabase DB password with value	(?:SUPABASE_DB_PASSWORD|NUXT_SUPABASE_DB_PASSWORD)=\s*["']?[^<>\s"']{8,}	\$\{[A-Z_]+\}|\$\(read_mobile_env [A-Z_]+\)
Supabase service role key	NUXT_SUPABASE_SERVICE_ROLE_KEY=\s*(?:eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|sb_secret_[A-Za-z0-9_-]{16,})
Turnstile secret (non-test value)	NUXT_TURNSTILE_SECRET_KEY=\s*\S+	1x0000000000000000000000000000000AA|\$\{[A-Z_]+\}|<[^>]+>|\.\.\.|\$\(read_mobile_env [A-Z_]+\)
PEM private key	-----BEGIN (RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----
AWS access key	AKIA[0-9A-Z]{16}
GitHub token	ghp_[A-Za-z0-9]{20,}
Anthropic key	sk-ant-[A-Za-z0-9_-]{10,}
OpenAI key	sk-(proj-)?[A-Za-z0-9]{20,}
PATEOF

GREP_TARGET=()
if [[ "${MODE}" == "--staged" ]]; then
  if git diff --cached --quiet; then
    echo "secret-scan: nothing staged, nothing to check."
    exit 0
  fi
  GREP_TARGET=(--cached)
fi

failures=0
while IFS=$'\t' read -r description pattern exclude; do
  if [[ -z "${description}" ]]; then
    continue
  fi
  matches="$(git grep -n -P "${pattern}" -- "${GREP_TARGET[@]}" . 2>/dev/null || true)"
  if [[ -n "${exclude:-}" && -n "${matches}" ]]; then
    matches="$(echo "${matches}" | grep -Pv "${exclude}" || true)"
  fi
  if [[ -n "${matches}" ]]; then
    echo "secret-scan FAIL: possible ${description} in tracked files:" >&2
    echo "${matches}" | head -10 >&2
    failures=$((failures + 1))
  fi
done <<< "${PATTERNS}"

if [[ "${failures}" -gt 0 ]]; then
  echo "secret-scan: ${failures} pattern(s) hit — rotate any real secret, remove it, then re-run." >&2
  exit 1
fi
echo "secret-scan: clean (tracked files contain no known secret values)."
