import { describe, it, expect, beforeAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54330/postgres'

function psql(sql: string): string {
  return execFileSync('psql', [DB_URL, '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()
}

describe('Phase 4 campaign capacity counts (server transactions)', () => {
  let reachable = true
  const owner = randomUUID()
  let campaignId = ''

  beforeAll(() => {
    try { psql('select 1') } catch { reachable = false; return }
    psql(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
      values ('${owner}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','cap-${owner.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false)
      on conflict (id) do nothing;
    `)
    campaignId = psql(`
      insert into public.campaigns (owner_id, title, capacity_mode, max_participants, status)
      values ('${owner}', 'Cap Test', 'limited', 2, 'published')
      returning id;
    `).split('\n')[0].trim()
  })

  it('holds seats atomically and enforces capacity', () => {
    if (!reachable) return
    psql(`select public.adjust_campaign_counts('${campaignId}', 1, 0);`)
    psql(`select public.adjust_campaign_counts('${campaignId}', 1, 0);`)
    const counts = psql(`select active_hold_count, confirmed_count from public.campaigns where id='${campaignId}';`)
    expect(counts).toContain('2|0')
    let threw = false
    try {
      psql(`select public.adjust_campaign_counts('${campaignId}', 1, 0);`)
    } catch { threw = true }
    expect(threw).toBe(true)
  })

  it('confirms seat by moving hold to confirmed', () => {
    if (!reachable) return
    psql(`select public.adjust_campaign_counts('${campaignId}', -1, 1);`)
    const counts = psql(`select active_hold_count, confirmed_count from public.campaigns where id='${campaignId}';`)
    expect(counts).toContain('1|1')
  })
})
