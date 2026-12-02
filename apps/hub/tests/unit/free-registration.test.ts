import { describe, it, expect, beforeAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54330/postgres'
function psql(sql: string): string {
  return execFileSync('psql', [DB_URL, '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()
}

describe('Phase 5 free event registration (FR-ARCH-02)', () => {
  let reachable = true
  const owner = randomUUID()
  const user = randomUUID()
  let campaignId = ''

  beforeAll(() => {
    try { psql('select 1') } catch { reachable = false; return }
    psql(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
      values
        ('${owner}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','fr-owner-${owner.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false),
        ('${user}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','fr-user-${user.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false)
      on conflict (id) do nothing;
    `)
    campaignId = psql(`
      insert into public.campaigns (owner_id, title, pricing_type, capacity_mode, max_participants, status)
      values ('${owner}', 'Free Camp', 'free', 'limited', 1, 'published')
      returning id;
    `).split('\n')[0].trim()
  })

  it('registers free campaign as confirmed (not_required)', () => {
    if (!reachable) return
    const regId = psql(`select public.register_free_campaign('${campaignId}', '${user}');`).split('\n')[0].trim()
    expect(regId).toMatch(/[0-9a-f-]{36}/)
    const row = psql(`select payment_status, payment_channel from public.registrations where id='${regId}';`)
    expect(row).toContain('not_required')
    const counts = psql(`select confirmed_count from public.campaigns where id='${campaignId}';`)
    expect(counts).toContain('1')
  })

  it('rejects when capacity exceeded', () => {
    if (!reachable) return
    const user2 = randomUUID()
    psql(`insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
      values ('${user2}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','fr-u2-${user2.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false) on conflict (id) do nothing;`)
    let threw = false
    try { psql(`select public.register_free_campaign('${campaignId}', '${user2}');`) } catch { threw = true }
    expect(threw).toBe(true)
  })
})
