export function formatCountdown(msRemaining: number): string {
  const total = Math.max(0, Math.floor(msRemaining / 1000))
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export function remainingMs(expiresAt: string | number | Date, now: number = Date.now()): number {
  const end = typeof expiresAt === 'number' ? expiresAt : new Date(expiresAt).getTime()
  return Math.max(0, end - now)
}
