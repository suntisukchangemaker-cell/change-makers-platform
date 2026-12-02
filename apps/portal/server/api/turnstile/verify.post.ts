// Canonical Turnstile siteverify (Nuxt server route)
// POST /api/turnstile/verify
// Body: { token: string, action?: string }

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const token = body?.token
  const action = body?.action || 'default'

  const secret = process.env.TURNSTILE_SECRET
  const hostnames = (process.env.TURNSTILE_HOSTNAMES || '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean)

  if (
    typeof token !== 'string' ||
    token.length === 0 ||
    token.length > 2048 ||
    !secret ||
    hostnames.length === 0
  ) {
    throw createError({ statusCode: 403, statusMessage: 'forbidden' })
  }

  const clientIp =
    getHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim() ||
    getHeader(event, 'x-real-ip') ||
    ''

  let result: { success?: boolean; hostname?: string; action?: string; 'error-codes'?: string[] }
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: clientIp,
      }),
    })
    if (!r.ok) throw new Error(`siteverify ${r.status}`)
    result = await r.json()
  } catch {
    throw createError({ statusCode: 403, statusMessage: 'forbidden' })
  }

  if (
    !result.success ||
    result.action !== action ||
    !result.hostname ||
    !hostnames.includes(result.hostname)
  ) {
    throw createError({ statusCode: 403, statusMessage: 'forbidden' })
  }

  return { success: true, action: result.action, hostname: result.hostname }
})