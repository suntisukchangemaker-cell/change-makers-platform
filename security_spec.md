# Security Specification — 3-App Civic Platform

## 1. Core Data Invariants
1. **Identity & Role Integrity**: A standard user (`public`) can NEVER self-assign `member`, `lead`, or `admin` in `org_roles/{uid}` or `admins/{uid}`. Only a verified Admin (`suntisuk.changemaker@gmail.com` bootstrapped or in `admins/{uid}`) may promote/demote roles.
2. **PII Isolation**: `users_private/{uid}` (email, phone, LINE userId) is strictly readable/writable only by `uid == request.auth.uid` or verified Admin.
3. **Master Gate Membership**: Sub-resources (`/projects/{projectId}/tasks/{taskId}`) require verified membership in `/projects/{projectId}/members/{uid}` or Org Staff/Admin status.
4. **Payment Integrity**: Public registrants creating/updating `campaigns/{campaignId}/registrations/{uid}` CANNOT self-set `paymentStatus = 'verified_manual'`, and cannot spoof `approvedBy`. Automated webhook confirmations require a server-verified HMAC receipt (`webhookReceiptSig`), while `cash`/`proxy_transfer` items remain `pending_staff_approval` until Web 2 Staff approves.
5. **Vault RBAC & Immutable Audit**: `vault_folders` / `vault_items` require folder permission or owner check. `vault_audit_logs` are append-only (`allow update, delete: if false`).
6. **Path & Size Hardening**: Every ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/list enforces strict `.size()` bounds.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Public user tries to write `org_roles/{uid}` with `{ role: 'admin' }`.
2. Non-owner authenticated user reads `users_private/{otherUid}`.
3. Unauthenticated user reads `vault_items/{itemId}` or `projects/{projectId}`.
4. User creates `campaigns/{id}/registrations/{otherUid}` spoofing another user's `uid`.
5. User sets `paymentStatus: 'verified_manual'` on a paid campaign registration without staff role.
6. User injects a ghost field `{ isAdmin: true, hacked: 1 }` into `users_public/{uid}`.
7. User injects a 200-char junk document ID into `projects/{junkId}`.
8. User tries to update or delete an existing `vault_audit_logs/{logId}` entry.
9. User creates a `vault_items/{itemId}` claiming `ownerId` of another user.
10. Public user creates or edits an `articles/{articleId}` without Staff role.
11. Staff user tries to write an article with `authorId` set to someone else's `uid`.
12. User reads `vault_items/{itemId}` belonging to another user's `personal` folder without permission.
