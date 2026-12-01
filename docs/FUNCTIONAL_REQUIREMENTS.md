# Functional Requirements — Change-Makers Platform

> Source: `.aistudio/artifacts/brain/1e42f626-5717-4e2e-b374-ff4ef88735eb/implementation_plan.md`
> Stack: Nuxt 4 Monorepo + Supabase (Postgres/Auth/Storage) + Cloudflare Pages
> Adapted from Firebase → Supabase. Every requirement has an ID (`FR-*`, `NFR-*`, `DM-*`, `SEC-*`).

## 0. How to use

- Implement in vertical slices: shared layer → Web 1 → Web 2 → Web 3.
- Reference IDs in commits/PRs.
- Do not invent table names or status enums outside this spec.

---

## 1. Overview & Core Concept

### FR-OV-01 — Three linked web apps
The platform consists of 3 Mobile-First Responsive web apps sharing one Supabase project, one unified user identity (`auth.users.id`), one RBAC system:

1. **Web 1 — Public Portal** (`portal`): public news + project recaps + event registration (free & paid via 10-min QR webhook), post-upload slip evidence, ticket status.
2. **Web 2 — Activist & Campaign Hub & Back Office** (`hub`): Asana-style project management, discussion threads, Web 1 CMS + capacity manager, registration/payment exception approval desk.
3. **Web 3 — Org Credential Vault** (`vault`): Passbolt-inspired password vault with folder/item-level sharing, password generator, TOTP, audit log, KeePass `.kdbx`/XML import & export.

Monorepo: pnpm workspace + Nuxt 4 Layers. Three deployable Nuxt apps on one Supabase project. Auth: Email/Password, Google, LINE (custom OIDC).

### FR-OV-02 — Personas
- **Public Member**: uses Web 1 via mobile; registers for events; pays via 10-min QR or uploads slip evidence later.
- **Staff & Activist**: uses Web 2 to plan work in boards, publish campaigns to Web 1, review registrations, upload slips on behalf of attendees; uses Web 3 for team credentials.
- **Org Admin & Finance Lead**: approves cash/proxy payments, audits bank webhook matching, manages vault permissions & audit logs.

### FR-OV-03 — Key value
- **Zero-Friction Payment Automation**: normal case — user pays QR within 10 min, system matches bank email via webhook and auto-confirms. No admin bottleneck. Still supports field flexibility (cash/proxy/slip upload later).
- **Passbolt Workflow + KeePass Portability**: import/export `.kdbx` freely; no vendor lock-in; granular sharing permissions.

---

## 2. User Review & Critical Decisions

- **FR-DEC-01 (10-Min QR Payment + Bank Email Webhook)**: Paid events use a **QR Code with 10-minute expiry** connected to a **bank email webhook** for automatic amount verification (normal case auto-confirms without manual approval).
- **FR-DEC-02 (Post-Upload Slip & Exception Approvals on Web 1 & Web 2)**:
  - Attendees can **upload payment slip evidence later on both Web 1 and Web 2** (normal QR payment does not block on manual approval).
  - Exception cases requiring staff approval: **cash payment to staff**, **proxy transfer (someone else pays)**, **off-window transfer (> 10 min)**. Slip upload available from both Web 1 and Web 2.
- **FR-DEC-03 (Flexible Capacity Control)**: Web 2 staff can set each campaign as **limited capacity** (e.g. 50 seats with temporary 10-min seat hold during payment) or **unlimited capacity**.
- **FR-DEC-04 (Web 3: Passbolt Core + KeePass Import/Export)**: Web 3 features: folder/item-level permissions (Read/Update/Owner), share to users/groups, password generator, TOTP/2FA, audit log, plus import/export KeePass (`.kdbx` and KeePass XML) with automatic group→folder mapping.
- **FR-DEC-05 (Core Constraints)**: Nuxt 4 Monorepo + Supabase, unified SSO via Email/Google/LINE (custom OIDC), no Voice/Video Call in Web 2, Web 2 is the Back Office of Web 1.

---

## 3. User Experience & Visual Design

### 3.1 Campaign, 10-Min QR Webhook & Slip Upload Flow

```
[Web 2: Create campaign]
  • Capacity: [Limited (e.g. 50 seats)] or [Unlimited]
  • Pricing: [Free] or [Paid (amount in THB)] ──► Publish to Web 1
                                                                    │
[Web 1: User registers] ◄───────────────────────────────────────────┘
  │
  ├─► (1) Free campaign: registration confirmed immediately
  │
  └─► (2) Paid campaign:
        ├─► [Normal: 10-min QR + Bank Email Webhook]
        │     • System creates QR (unique amount/reference) + temporary 10-min seat hold
        │     • Bank deposit email → Email Parser → Webhook to system
        │     • Auto-confirm (verified_auto) without manual approval
        │     • User can upload slip later on Web 1 (or staff uploads on Web 2)
        │
        └─► [Exception: cash / proxy transfer / off-window (>10 min)]
              • Select special channel → upload slip/receipt (Web 1 or Web 2)
              • Status pending_staff_approval → Web 2 staff approves (verified_manual)
```

### FR-UX-01 — Web 1 Registration, Countdown & Later Slip Upload
- Campaign page shows clear seat status (`ไม่จำกัด` or `เหลือ X ที่นั่ง`) and price (`ฟรี` or `QR Code X บาท`).
- QR payment opens a **10:00 countdown** screen with unique amount/reference (for accurate bank email matching) and real-time status.
- On webhook verification, screen transitions to "ยืนยันสิทธิ์อัตโนมัติแล้ว" immediately; an **"อัปโหลดสลิปเก็บเป็นหลักฐานเพิ่มเติม"** button remains available.
- If user selects **cash / proxy transfer**, system opens slip upload or note field → queued for Web 2 approval.

### FR-UX-02 — Web 2 Back Office, Slip Desk & Asana Workspace
- **Registrations & Payments** tab with clear filters: `ยืนยันอัตโนมัติ (Webhook)` · `รออนุมัติ (เงินสด/ฝากโอน)` · `รอชำระ (10 นาที)` · `แนบสลิปแล้ว / ยังไม่แนบสลิป`
- Staff can **upload slip on behalf of a registrant** from Web 2 (e.g. attendee sent slip via LINE chat), and approve cash/proxy cases.
- **Web 1 CMS** tab: create campaign page, set `capacityMode` (limited/unlimited), `maxParticipants`, price, draft/publish news and project recaps to Web 1.

### FR-UX-03 — Web 3 Passbolt-style Vault & KeePass Import/Export
- **Resource & Folder Workspace**: left side = folder list (personal/team/collections), right side = account table with Quick Copy Username, Quick Copy Password, Copy TOTP, and **Share** button to set per-user/group permissions (`Read` / `Update` / `Owner`).
- **KeePass Import/Export Modal**: upload `.kdbx` or `.xml` → enter KeePass file password → preview mapping → choose import as new folder or merge into existing; export owned folders as `.kdbx` for offline backup.

### FR-UX-04 — Visual Identity
- **Aesthetic**: *Civic Editorial & Tactical Workspace* — Web 1 light/airy for reading news; Web 2 & 3 dense information with tables and status.
- **Color Palette (60-30-10)**:
  - 60% Neutral Canvas: Light `#F8FAFC` / `#FFFFFF`; Dark (Web 2 & 3) `#0B1120`
  - 30% Structural Surfaces: 1px hairline `#E2E8F0`, no nested cards
  - 10% Accent: Civic Indigo `#2563EB` for primary actions; status colors with labels (`#0D9488` auto-confirmed/approved, `#D97706` 10-min countdown/pending, `#DC2626` expired/rejected)
- **Typography**: Display/Headings = `Plus Jakarta Sans` + `Noto Sans Thai`; Body = `Sarabun` / `Noto Sans Thai`; Countdown/Currency/Credentials/Audit Logs = `JetBrains Mono` with `tabular-nums`.
- **Mobile-First**: Fixed Bottom Tab Bar ≤ 64px (sticky surface ≤ 15% of screen), touch targets ≥ 44x44px. Desktop: Sidebar + Multi-column Kanban/Vault view.
- **Zero-Pill Metadata**: metadata separated by `·`, reduce color badge clutter.

### FR-UX-05 — Interactive Feedback & Motion
- Live payment countdown & webhook listener: 10-min countdown synced to server `expiresAt`; auto-transition on Firestore update from webhook.
- KeePass import validation: show progress + summary of folders/entries before confirm.

---

## 4. Key Product Decisions & Trade-Offs

- **FR-DEC-06 (Nuxt 4 Monorepo + Shared Layer)**: pnpm Workspace + Nuxt 4 Layers share Auth, RBAC, Design Tokens; deploy 3 separate Nuxt apps on one Supabase project. Rationale: clear app size and security boundaries while sharing session/uid.
- **FR-DEC-07 (Bank Email-to-Webhook + 10-Min Hold)**: on registration, create `payment_intents` with 10-min expiry and unique match amount/reference. Bank email → Email Worker/Apps Script → signed Webhook → atomic transaction match → `verified_auto`. Capacity lock via Firestore transaction for `limited` mode; release seat after 10 min without payment.
- **FR-DEC-08 (Dual-Track Slip Upload)**: Track A (normal QR webhook) = slip upload is evidence only, doesn't affect verified status. Track B (cash/proxy/expired) = requires Web 2 staff approval (`pending_staff_approval` → `verified_manual`). Both tracks allow slip upload from Web 1 and Web 2.
- **FR-DEC-09 (Passbolt Core + KeePass Portability)**: Web 3 RBAC follows Passbolt (group/team + individual sharing, 3 levels: Read/Update/Owner, password generator, TOTP, audit log) plus KeePass `.kdbx`/XML import/export via `kdbxweb` (in-memory, ask KeePass password only during import/export). Uses server-mediated AES-256-GCM envelope encryption for mobile/SSO convenience; can add OpenPGP layer later.

---

## 5. Technical Architecture & Data Strategy

### FR-ARCH-01 — System architecture
Nuxt 4 Monorepo (pnpm workspace) with shared layer (Auth, RBAC, Design System). Three deployable Nuxt apps on Cloudflare Pages. Backend: Supabase (Postgres/Auth/Storage). External hooks: LINE OAuth → custom token, Bank Email Parser → signed webhook, Capacity Lock & Expiry Job, Vault AES-GCM + `.kdbx` engine.

### FR-ARCH-02 — 10-Minute QR Payment Webhook & Exception Flow
1. User registers (Web 1)
2. Firestore/Supabase transaction checks capacity (`limited`/`unlimited`)
3. Create `payment_intent` (`awaiting_payment`, `expiresAt = now + 10m`, `matchAmount`)
4. Normal path: bank sends deposit email → Email Worker/Apps Script → signed Webhook POST → Backend handler verifies signature + time window → matches amount/ref → updates `verified_auto` (slip upload optional later from Web 1 or Web 2)
5. Exception path: cash/proxy/off-window → user or staff uploads slip → `pending_staff_approval` → staff approves in Web 2 (`verified_manual`)

### FR-DM-01 — Unified Data Model (Supabase tables)

| Group | Tables | Security |
|---|---|---|
| **1. Unified Users & Roles** | `profiles`, `accounts`, `org_roles` (`public`/`member`/`lead`/`admin`) | PII isolation: private data readable/writable only by owner or admin; org_roles writable only by admin/server |
| **2. Web 2 Core: Projects & Threads** | `projects`, `project_members`, `tasks`, `threads`, `comments` | Master gate: access to task/thread only if member of project |
| **3. Web 1↔Web 2: Campaigns, Capacity & Payments** | `campaigns` (`source_project_id`, `pricing_type`: free/paid, `fee_amount`, `capacity_mode`: unlimited/limited, `max_participants`, `confirmed_count`, `active_hold_count`); `registrations` (`payment_channel`: qr_webhook/cash/proxy_transfer, `payment_status`: not_required/awaiting_qr/verified_auto/pending_staff_approval/verified_manual/expired/rejected, `slip_storage_path`, `slip_uploaded_by`, `slip_uploaded_at`); `payment_intents` (`campaign_id`, `uid`, `match_amount`, `expires_at`, `matched_email_tx_id`); `articles` (`source_project_id`, `article_type`: news/project_recap) | Capacity & payment guard: counts updated only via server transaction; users can upload slip on own registration but cannot set verified_auto/verified_manual; verified_auto writable only by webhook endpoint (HMAC verified); verified_manual writable only by Web 2 staff |
| **4. Web 3: Passbolt Vault & KeePass** | `vault_groups`, `vault_group_members`, `vault_folders`, `vault_folder_permissions` (role: read/update/owner), `vault_items` (`folder_id`, `encrypted_payload`, `totp_encrypted`, `password_updated_at`), `vault_item_permissions`, `vault_audit_logs` (`action`: read/copy/create/update/share/import_kdbx/export_kdbx) | Granular RBAC + immutable audit log; log import/export events |

### FR-ARCH-03 — Interactive Component & State Mapping

**Web 1 (Public Portal)**:
- Campaign card & seat indicator: show seat status (`ไม่จำกัด` or `เหลือ X ที่นั่ง` with `tabular-nums`) and price (`ฟรี` or `QR Code X บาท`)
- 10-Min QR Checkout & Countdown Panel: starts payment intent, shows QR, countdown vs `expiresAt`, listens for auto-confirmation via realtime, buttons to switch to proxy/cash, and "upload slip later" even after verified

**Web 2 (Hub & Back Office)**:
- Project workspace tabs: Asana Board/List · Discussion Threads · Web 1 CMS (set capacityMode, maxParticipants, price, draft/publish news & recaps) · Registrations & Payments (totals, upload slip for registrant, record cash/proxy, approve)

**Web 3 (Passbolt-inspired Vault)**:
- Folder tree & resource table: filter by folder/group, show permission level (Read/Update/Owner), Share modal (per-user/group), password generator + TOTP live timer
- KeePass `.kdbx` Import/Export Wizard: read/create `.kdbx` or KeePass XML with preview mapping (KeePass Group ↔ Web 3 Folder) before commit

---

## 6. Non-Functional Requirements (NFR)

- **NFR-01 Performance**: Mobile-First, LCP < 2.5s, TTI < 3.5s.
- **NFR-02 Accessibility**: WCAG 2.1 AA, 44x44px touch targets, keyboard navigation, screen reader support.
- **NFR-03 Security**: RLS on all tables, HMAC webhook verification, AES-256-GCM vault encryption, audit log immutability.
- **NFR-04 Scalability**: Supabase auto-scaling, Cloudflare Pages edge delivery.
- **NFR-05 i18n**: Thai + English support.

---

## 7. Security Requirements (SEC)

- **SEC-01**: All tables have RLS policies; no public write without auth.
- **SEC-02**: Payment status transitions enforced server-side only (webhook or staff).
- **SEC-03**: Vault items encrypted at rest (AES-256-GCM), decrypted only via server API with permission check.
- **SEC-04**: Audit logs immutable (no update/delete).
- **SEC-05**: Webhook endpoint validates HMAC signature.

---

## 8. Implementation Phases

- **Phase 1**: Monorepo scaffold + Supabase schema + RLS (done)
- **Phase 2**: Supabase Auth & RLS (done)
- **Phase 3**: Web 2 projects/tasks/threads (API routes, composables, pages)
- **Phase 4**: Web 2 CMS & capacity manager
- **Phase 5**: Web 1 registration + 10-min QR payment + webhook
- **Phase 6**: Web 1 slip upload + exception approval
- **Phase 7**: Web 3 vault (folders, items, sharing, audit log)
- **Phase 8**: Web 3 KeePass import/export
- **Phase 9**: Polish, testing, deployment

---

## 9. Acceptance Criteria

- All FR-* requirements implemented and tested.
- All NFR-* and SEC-* requirements verified.
- E2E tests pass for all user flows.
- Deployed to production on Cloudflare Pages.