# Requirement Specification — Change-Makers Platform (Supabase)

> Stack: Nuxt 4 Monorepo + Supabase (Postgres/Auth/Storage) + Cloudflare Workers
> Project: https://yfirbvtbhddfdipnvpix.supabase.co
> Source: `.aistudio/.../implementation_plan.md` (adapted from Firebase → Supabase)

## 0. How to use

- Implement in vertical slices: shared layer → Web 1 → Web 2 → Web 3.
- Every requirement has an ID (`FR-*`, `NFR-*`, `DM-*`, `SEC-*`). Reference IDs in commits/PRs.
- Do not invent table names or status enums outside this spec.

## 1. Project Overview

3 Mobile-First Responsive web apps sharing one Supabase project, one unified
user identity (`auth.users.id`), one RBAC system:

1. **Web 1 — Public Portal** (`portal`): public news + project recaps + event registration (free & paid via 10-min QR webhook), post-upload slip evidence, ticket status.
2. **Web 2 — Activist & Campaign Hub & Back Office** (`hub`): Asana-style project management, discussion threads, Web 1 CMS + capacity manager, registration/payment exception approval desk.
3. **Web 3 — Org Credential Vault** (`vault`): Passbolt-inspired password vault with folder/item-level sharing, password generator, TOTP, audit log, KeePass `.kdbx`/XML import & export.

Monorepo: pnpm workspace + Nuxt 4 Layers. Three deployable Nuxt apps on one Supabase project (subdomains). Auth: Email/Password, Google, LINE (custom OIDC).

## 2. Personas & Roles

Roles stored in `org_roles` table: `public` | `member` | `lead` | `admin`.

## 3. Functional Requirements

(See original implementation_plan.md §1-3; unchanged except backend = Supabase.)

### Shared (SHR)
- SHR-1 Nuxt 4 monorepo with pnpm workspace; shared layer exports Auth, RBAC, Design Tokens, Supabase client.
- SHR-2 Single Supabase project; 3 hosting sites.
- SHR-3 Unified Auth session across subdomains via Supabase Auth.
- SHR-4 Role claims enforced client-side (route guards) and server-side (RLS + Edge Functions).
- SHR-5 Design system: Civic Indigo `#2563EB`, status colors, fonts (Plus Jakarta Sans, Noto Sans Thai, Sarabun, JetBrains Mono).
- SHR-6 Mobile-First: bottom tab bar ≤64px, tap targets ≥44×44px.
- SHR-7 Dark mode for Web 2 & Web 3.

### Web 1 (W1)
- W1-1 Public feed of news + project recaps.
- W1-2 Event listing with seat indicator (`ไม่จำกัด` or `เหลือ X ที่นั่ง`) and fee.
- W1-3 Registration: free → `confirmed`; paid → 10-min payment intent + QR + seat hold.
- W1-4 10-min QR checkout: countdown from `expires_at`, QR with unique `match_amount`, real-time via Supabase Realtime, auto-transition to `verified_auto` on webhook.
- W1-5 Post-verification: "ยืนยันสิทธิ์อัตโนมัติแล้ว" + button "อัปโหลดสลิปเก็บเป็นหลักฐานเพิ่มเติม".
- W1-6 Exception channel: "ชำระเงินสดหน้างาน / ฝากผู้อื่นโอน" → slip upload → `pending_staff_approval`.
- W1-7 User can upload slip evidence anytime (post-upload) for both tracks.
- W1-8 Ticket/registration status page.

### Web 2 (W2)
- W2-1 Asana-style project management: projects, members, tasks (Board/List/My Tasks).
- W2-2 Discussion threads per project/topic with comments.
- W2-3 Web 1 CMS: create/edit campaigns, set capacityMode, maxParticipants, pricingType, feeAmount, draft news/recaps, publish.
- W2-4 Registrations & Payments desk: real-time list with filters, staff slip upload on behalf, record cash/proxy, approve exceptions.
- W2-5 Project recap publishing.

### Web 3 (W3)
- W3-1 Passbolt-style: folders + resource table, Quick Copy, Share modal.
- W3-2 Sharing at folder/item level with Read/Update/Owner to individuals/groups.
- W3-3 Password generator.
- W3-4 TOTP/2FA storage + live timer.
- W3-5 Audit log (immutable).
- W3-6 KeePass import: `.kdbx`/`.xml`, password, preview mapping, confirm.
- W3-7 KeePass export: export owned folders to `.kdbx`.
- W3-8 Server-mediated AES-256-GCM envelope encryption (SSO-friendly).

### Payment (PAY)
- PAY-1 On paid registration: create `payment_intents` with `status: awaiting_payment`, `expires_at = now + 10min`, `match_amount`.
- PAY-2 Seat hold for `limited`: transaction checks `confirmed + active_holds < max_participants`; release on expiry.
- PAY-3 Bank email → webhook: email parser POSTs signed payload (HMAC) to Edge Function.
- PAY-4 Webhook handler: verify signature + expiry + match → update to `verified_auto` via transaction.
- PAY-5 Evidence slip upload optional post-verification on both Web 1 & Web 2.
- PAY-6 Exception track: cash/proxy/expired → `pending_staff_approval` → staff approves → `verified_manual`.
- PAY-7 Staff can upload slip on behalf from Web 2.

### Capacity (CAP)
- CAP-1 `capacityMode`: `unlimited` or `limited`.
- CAP-2 `limited`: `max_participants`, `confirmed_count`, `active_hold_count`. Enforce via server transaction.
- CAP-3 Hold expiry releases seat (pg_cron or Edge Function scheduled).

## 4. Data Model (Supabase Postgres)

Schema applied via migrations (see `supabase/migrations/`).

### Users & Roles
- `accounts` (id → auth.users, account_type, account_status)
- `org_roles` (user_id, role, granted_by, granted_at)
- `users_public` (id, display_name, avatar_url, bio, timestamps)
- `users_private` (user_id, birth_year, gender, address_*, updated_at)

### Web 2 Core
- `projects` (id, name, description, owner_id, timestamps)
- `project_members` (project_id, user_id, role) PK
- `project_tasks` (id, project_id, title, description, assignee_id, status, due_date, timestamps)
- `threads` (id, project_id, title, created_by, created_at)
- `thread_comments` (id, thread_id, user_id, content, timestamps, deleted_at)

### Campaigns & Payments
- `campaigns` (id, source_project_id, title, description, pricing_type, fee_amount, capacity_mode, max_participants, confirmed_count, active_hold_count, status, created_by, timestamps)
- `campaign_registrations` (campaign_id, user_id PK, payment_channel, payment_status, slip_storage_path, slip_uploaded_by, slip_uploaded_at, created_at)
- `payment_intents` (id, campaign_id, user_id, match_amount, expires_at, matched_email_tx_id, status, created_at)
- `articles` (id, source_project_id, article_type, title, content, published_at, created_by, created_at)

### Vault
- `vault_groups` (id, name, created_by, created_at)
- `vault_group_members` (group_id, user_id, role) PK
- `vault_folders` (id, name, parent_id, created_by, created_at)
- `vault_folder_permissions` (folder_id, principal_id, role) PK
- `vault_items` (id, folder_id, name, encrypted_payload, totp_encrypted, password_updated_at, created_by, timestamps)
- `vault_item_permissions` (item_id, principal_id, role) PK
- `vault_audit_logs` (id, user_id, action, resource_type, resource_id, metadata, created_at) — immutable

## 5. Security (RLS)

All tables have RLS enabled. Policies:
- SEC-1 `users_private` readable/writable only by owner or admin.
- SEC-2 `org_roles` writable only by admin/service role.
- SEC-3 Task/Thread access gated by `project_members`.
- SEC-4 `confirmed_count`/`active_hold_count` updated only via server (Edge Function / service role).
- SEC-5 Users may upload slip but cannot set `payment_status` to `verified_auto`/`verified_manual`.
- SEC-6 `verified_auto` writable only by HMAC-verified webhook Edge Function; `verified_manual` only by staff.
- SEC-7 Vault permissions checked at folder and item level before decryption.
- SEC-8 Audit logs immutable (no update/delete).

## 6. UI/UX

- UX-1 Aesthetic: Civic Editorial & Tactical Workspace.
- UX-2 Mobile bottom tab bar ≤64px, tap targets ≥44×44px.
- UX-3 Desktop: sidebar + multi-column.
- UX-4 Zero-pill metadata.
- UX-5 Live 10-min countdown driven by server `expires_at`.
- UX-6 KeePass import preview.
- UX-7 Vault: password generator, TOTP timer, share modal.

## 7. Non-Functional

- NFR-1 Performance: mobile-first.
- NFR-2 Security: HMAC webhooks, PII isolation, server-authoritative state.
- NFR-3 Reliability: idempotent webhook, capacity transactions.
- NFR-4 Portability: KeePass import/export.
- NFR-5 Observability: audit logs, webhook logging.
- NFR-6 Accessibility.

## 8. Out of Scope

- Voice/Video call.
- Payment gateway (using bank email webhook).
- End-to-end OpenPGP (deferred).

## 9. Acceptance Criteria

1. Public user registers free event → `confirmed` immediately.
2. Paid event → 10-min QR countdown → auto-verified on webhook match within 10 min.
3. Seat count never exceeds `max_participants` under concurrency.
4. User can upload slip evidence after verification without changing status.
5. Cash/proxy/expired cases appear in Web 2 filter and can be approved → `verified_manual`.
6. Staff can upload slip on behalf from Web 2.
7. Web 2 can create campaign with capacityMode and publish to Web 1.
8. Vault supports sharing with Read/Update/Owner + immutable audit log.
9. KeePass `.kdbx` import maps groups→folders with preview; export produces valid `.kdbx`.
10. RLS prevents client from setting `verified_auto`/`verified_manual` or modifying counts.

## 10. Implementation Order

1. Shared layer (Auth, RBAC, Supabase client, design tokens).
2. Supabase Auth providers (Email/Google/LINE) + RLS skeleton.
3. Web 2 projects/tasks/threads.
4. Campaign CMS + capacity (transactions).
5. Web 1 registration + 10-min QR + webhook + exception slip flow.
6. Web 1 public feed + articles/recaps.
7. Web 3 vault (folders, items, sharing, generator, TOTP, audit log).
8. KeePass import/export.
9. Polish: theming, motion, accessibility, tests.

## 11. Reference

- Original plan: `.aistudio/.../implementation_plan.md`
- Tech: Nuxt 4, pnpm workspace, Supabase (Postgres/Auth/Storage), Cloudflare Workers, VueFire→@supabase/ssr, kdbxweb.
- Supabase project: https://yfirbvtbhddfdipnvpix.supabase.co