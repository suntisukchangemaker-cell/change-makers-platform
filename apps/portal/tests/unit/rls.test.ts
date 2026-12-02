import { describe, it, expect, beforeAll } from 'vitest'

const SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54331'
const ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'

async function rest(path: string, init: RequestInit = {}, key = ANON_KEY) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init.headers || {}),
    },
  })
  const text = await res.text()
  let body: unknown = null
  try { body = text ? JSON.parse(text) : null } catch { body = text }
  return { status: res.status, body }
}

let supabaseAvailable = false

beforeAll(async () => {
  try {
    const r = await rest('campaigns?select=id&limit=1')
    supabaseAvailable = r.status < 500
  } catch {
    supabaseAvailable = false
  }
})

describe('RLS verification (Phase 2)', () => {
  it('anon can read only published campaigns', async () => {
    if (!supabaseAvailable) return
    const draft = await rest('campaigns', {
      method: 'POST',
      body: JSON.stringify({ title: 'RLS Draft', status: 'draft', capacity_mode: 'unlimited', price_thb: 0 }),
    }, SERVICE_KEY)
    const published = await rest('campaigns', {
      method: 'POST',
      body: JSON.stringify({ title: 'RLS Published', status: 'published', capacity_mode: 'unlimited', price_thb: 0 }),
    }, SERVICE_KEY)

    const getId = (b: unknown) => (Array.isArray(b) ? (b[0] as { id?: string } | undefined)?.id : (b as { id?: string } | null)?.id)
    const draftId = getId(draft.body)
    const pubId = getId(published.body)

    const { status, body } = await rest('campaigns?select=id,status,title')
    expect(status).toBe(200)
    const ids = (Array.isArray(body) ? body : []).map((r: { id: string }) => r.id)
    if (pubId) expect(ids).toContain(pubId)
    if (draftId) expect(ids).not.toContain(draftId)

    if (draftId) await rest(`campaigns?id=eq.${draftId}`, { method: 'DELETE' }, SERVICE_KEY)
    if (pubId) await rest(`campaigns?id=eq.${pubId}`, { method: 'DELETE' }, SERVICE_KEY)
  })

  it('anon can read only published articles', async () => {
    if (!supabaseAvailable) return
    const draft = await rest('articles', {
      method: 'POST',
      body: JSON.stringify({ title: 'RLS Draft Article', status: 'draft', type: 'news' }),
    }, SERVICE_KEY)
    const published = await rest('articles', {
      method: 'POST',
      body: JSON.stringify({ title: 'RLS Published Article', status: 'published', type: 'news' }),
    }, SERVICE_KEY)

    const getId = (b: unknown) => (Array.isArray(b) ? (b[0] as { id?: string } | undefined)?.id : (b as { id?: string } | null)?.id)
    const draftId = getId(draft.body)
    const pubId = getId(published.body)

    const { status, body } = await rest('articles?select=id,status,title')
    expect(status).toBe(200)
    const ids = (Array.isArray(body) ? body : []).map((r: { id: string }) => r.id)
    if (pubId) expect(ids).toContain(pubId)
    if (draftId) expect(ids).not.toContain(draftId)

    if (draftId) await rest(`articles?id=eq.${draftId}`, { method: 'DELETE' }, SERVICE_KEY)
    if (pubId) await rest(`articles?id=eq.${pubId}`, { method: 'DELETE' }, SERVICE_KEY)
  })

  it('anon cannot insert into vault_folders', async () => {
    if (!supabaseAvailable) return
    const { status } = await rest('vault_folders', {
      method: 'POST',
      body: JSON.stringify({ name: 'should-fail' }),
    })
    expect(status).toBeGreaterThanOrEqual(400)
  })
})
