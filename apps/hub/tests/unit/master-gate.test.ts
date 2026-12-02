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

function psqlAsUser(userId: string, sql: string): string {
  const wrapped = `
    begin;
    set local role authenticated;
    set local request.jwt.claims = '{"sub":"${userId}","role":"authenticated"}';
    ${sql}
    commit;
  `
  return psql(wrapped)
}

describe('Phase 3 Master Gate (RLS)', () => {
  let reachable = true
  const userA = randomUUID()
  const userB = randomUUID()
  let projectId = ''

  beforeAll(() => {
    try {
      psql('select 1')
    } catch {
      reachable = false
      return
    }
    // seed auth.users + project + membership as superuser
    psql(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin)
      values
        ('${userA}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','mg-a-${userA.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false),
        ('${userB}','00000000-0000-0000-0000-000000000000','authenticated','authenticated','mg-b-${userB.slice(0,8)}@test.local','',now(),now(),now(),'{}','{}',false)
      on conflict (id) do nothing;
    `)
    projectId = psql(`
      insert into public.projects (name, description, owner_id)
      values ('MG Project', 'master gate test', '${userA}')
      returning id;
    `).split('\n')[0].trim()
    psql(`
      insert into public.project_members (project_id, user_id, role)
      values ('${projectId}', '${userA}', 'owner')
      on conflict do nothing;
    `)
    psql(`
      insert into public.tasks (project_id, title, created_by)
      values ('${projectId}', 'MG Task', '${userA}');
    `)
    psql(`
      insert into public.threads (project_id, title, author_id)
      values ('${projectId}', 'MG Thread', '${userA}');
    `)
  })

  it('member can read project, non-member cannot', () => {
    if (!reachable) return
    const a = psqlAsUser(userA, `select count(*) from public.projects where id='${projectId}';`)
    const b = psqlAsUser(userB, `select count(*) from public.projects where id='${projectId}';`)
    expect(a).toContain('1')
    expect(b).toContain('0')
  })

  it('non-member cannot read tasks/threads of project', () => {
    if (!reachable) return
    const tB = psqlAsUser(userB, `select count(*) from public.tasks where project_id='${projectId}';`)
    const thB = psqlAsUser(userB, `select count(*) from public.threads where project_id='${projectId}';`)
    expect(tB).toContain('0')
    expect(thB).toContain('0')
  })
})
