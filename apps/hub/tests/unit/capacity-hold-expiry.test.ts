import { describe, it, expect, beforeAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54330/postgres'
function psql(sql: string): string {
  return execFileSync('psql', [DB_URL, '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()
}

describe('Phase 5 capacity hold expiry (FR-ARCH-02)', () => {
  let reachable = true
  const owner = randomUUID()
  const user = randomUUID()
  let campaignId = ''
  let intentId = ''

  beforeAll(() => {
    try { psql('select 1') } catch { reachable = false; return }
    psql(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
      values
        ('${owner}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ex-o-${owner.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false),
        ('${user}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ex-u-${user.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false)
      on conflict (id) do nothing;
    `)
    campaignId = psql(`insert into public.campaigns (owner_id,title,pricing_type,fee_amount,capacity_mode,max_participants,status)
      values ('${owner}','Expire Camp','paid',100,'limited',5,'published') returning id;`).split('\n')[0].trim()
    intentId = psql(`select public.create_payment_intent('${campaignId}','${user}');`).split('\n')[0].trim()
    psql(`update public.payment_intents set expires_at = now() - interval '1 minute' where id='${intentId}';`)
  })

  it('expires stale intents and releases holds', () => {
    if (!reachable) return
    const n = psql(`select public.expire_stale_payment_intents();`).split('\n')[0].trim()
    expect(Number(n)).toBeGreaterThanOrEqual(1)
    const intent = psql(`select status from public.payment_intents where id='${intentId}';`)
    expect(intent).toBe('expired')
    const reg = psql(`select payment_status from public.registrations where campaign_id='${campaignId}' and user_id='${user}';`)
    expect(reg).toBe('expired')
    const counts = psql(`select active_hold_count, confirmed_count from public.campaigns where id='${campaignId}';`)
    expect(counts).toBe('0|0')
  })
})
