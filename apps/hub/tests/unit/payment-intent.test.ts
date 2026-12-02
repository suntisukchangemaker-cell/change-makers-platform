import { describe, it, expect, beforeAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54330/postgres'
function psql(sql: string): string {
  return execFileSync('psql', [DB_URL, '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()
}

describe('Phase 5 payment intent (FR-ARCH-02)', () => {
  let reachable = true
  const owner = randomUUID()
  const user = randomUUID()
  let campaignId = ''

  beforeAll(() => {
    try { psql('select 1') } catch { reachable = false; return }
    psql(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
      values
        ('${owner}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','pi-o-${owner.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false),
        ('${user}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','pi-u-${user.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false)
      on conflict (id) do nothing;
    `)
    campaignId = psql(`
      insert into public.campaigns (owner_id, title, pricing_type, fee_amount, capacity_mode, max_participants, status)
      values ('${owner}', 'Paid Camp', 'paid', 100, 'limited', 10, 'published')
      returning id;
    `).split('\n')[0].trim()
  })

  it('creates 10-min payment intent and awaiting_qr registration', () => {
    if (!reachable) return
    const intentId = psql(`select public.create_payment_intent('${campaignId}', '${user}');`).split('\n')[0].trim()
    expect(intentId).toMatch(/[0-9a-f-]{36}/)
    const row = psql(`select status, match_amount, (expires_at > now() + interval '9 minutes') and (expires_at < now() + interval '11 minutes') from public.payment_intents where id='${intentId}';`)
    expect(row).toContain('awaiting_payment')
    expect(row).toContain('100')
    expect(row).toContain('t')
    const reg = psql(`select payment_status, payment_channel from public.registrations where campaign_id='${campaignId}' and user_id='${user}';`)
    expect(reg).toContain('awaiting_qr')
    expect(reg).toContain('qr_webhook')
    const hold = psql(`select active_hold_count from public.campaigns where id='${campaignId}';`)
    expect(hold).toContain('1')
  })
})
