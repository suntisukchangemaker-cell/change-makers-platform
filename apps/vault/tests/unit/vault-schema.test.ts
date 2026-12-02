import { describe, it, expect, beforeAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54330/postgres'
function psql(sql: string): string {
  return execFileSync('psql', [DB_URL, '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()
}

describe('Phase 7 vault schema (FR-DM-01, W3-1)', () => {
  let reachable = true
  const owner = randomUUID()
  const other = randomUUID()

  beforeAll(() => {
    try { psql('select 1') } catch { reachable = false; return }
    for (const [id, tag] of [[owner,'own'],[other,'oth']] as const) {
      psql(`insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
        values ('${id}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','vlt-${tag}-${id.slice(0,6)}@test.local','',now(),now(),now(),'{}','{}',false) on conflict (id) do nothing;`)
    }
  })

  it('creates folder, item, folder permission, and audit log', () => {
    if (!reachable) return
    const folderId = psql(`insert into public.vault_folders (owner_id, name) values ('${owner}','Secrets') returning id;`).split('\n')[0].trim()
    expect(folderId).toMatch(/^[0-9a-f-]{36}$/)

    psql(`insert into public.vault_folder_permissions (folder_id, user_id, role) values ('${folderId}','${other}','read');`)
    const perm = psql(`select role from public.vault_folder_permissions where folder_id='${folderId}' and user_id='${other}';`)
    expect(perm).toBe('read')

    const itemId = psql(`insert into public.vault_items (folder_id, owner_id, title, encrypted_payload) values ('${folderId}','${owner}','API Key','enc:v1:test') returning id;`).split('\n')[0].trim()
    expect(itemId).toMatch(/^[0-9a-f-]{36}$/)

    const logId = psql(`insert into public.vault_audit_logs (actor_id, item_id, action) values ('${owner}','${itemId}','create') returning id;`).split('\n')[0].trim()
    expect(logId).toMatch(/^[0-9a-f-]{36}$/)
  })
})
