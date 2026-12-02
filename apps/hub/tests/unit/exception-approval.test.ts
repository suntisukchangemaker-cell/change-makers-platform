import { describe, it, expect, beforeAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54330/postgres'
function psql(sql: string): string {
  return execFileSync('psql', [DB_URL, '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
  }).trim()
}

describe('Phase 5 exception slip flow + staff approval (FR-DEC-02)', () => {
  let reachable = true
  const owner = randomUUID()
  const user = randomUUID()
  const user2 = randomUUID()
  let campaignId = ''
  let regId = ''
  let regId2 = ''

  beforeAll(() => {
    try { psql('select 1') } catch { reachable = false; return }
    for (const [id, tag] of [[owner,'own'],[user,'u1'],[user2,'u2']] as const) {
      psql(`insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
        values ('${id}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','exap-${tag}-${id.slice(0,6)}@test.local','',now(),now(),now(),'{}','{}',false) on conflict (id) do nothing;`)
    }
    campaignId = psql(`insert into public.campaigns (owner_id,title,pricing_type,fee_amount,capacity_mode,max_participants,status)
      values ('${owner}','Cash Camp','paid',200,'limited',10,'published') returning id;`).split('\n')[0].trim()
    regId = psql(`select public.submit_exception_registration('${campaignId}','${user}','cash','slips/test1.jpg');`).split('\n')[0].trim()
    regId2 = psql(`select public.submit_exception_registration('${campaignId}','${user2}','proxy_transfer','slips/test2.jpg');`).split('\n')[0].trim()
  })

  it('submits exception registration as pending_staff_approval', () => {
    if (!reachable) return
    const row = psql(`select payment_status, payment_channel, slip_storage_path from public.registrations where id='${regId}';`)
    expect(row).toContain('pending_staff_approval')
    expect(row).toContain('cash')
    expect(row).toContain('slips/test1.jpg')
  })

  it('staff approves to verified_manual and increments confirmed', () => {
    if (!reachable) return
    psql(`select public.approve_exception_registration('${regId}', '${owner}');`)
    const row = psql(`select payment_status from public.registrations where id='${regId}';`)
    expect(row).toBe('verified_manual')
    const counts = psql(`select confirmed_count from public.campaigns where id='${campaignId}';`)
    expect(counts).toBe('1')
  })

  it('staff rejects registration', () => {
    if (!reachable) return
    psql(`select public.reject_exception_registration('${regId2}', '${owner}');`)
    const row = psql(`select payment_status from public.registrations where id='${regId2}';`)
    expect(row).toBe('rejected')
  })
})
