export interface PasswordGeneratorOptions {
  length: number
  upper: boolean
  lower: boolean
  digits: boolean
  symbols: boolean
}

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?'

function rand(max: number): number {
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return arr[0] % max
}

function pick(chars: string): string {
  return chars[rand(chars.length)]
}

export function generatePassword(opts: PasswordGeneratorOptions): string {
  const length = Math.max(4, Math.floor(opts.length || 16))
  const pools: string[] = []
  if (opts.upper) pools.push(UPPER)
  if (opts.lower) pools.push(LOWER)
  if (opts.digits) pools.push(DIGITS)
  if (opts.symbols) pools.push(SYMBOLS)
  if (pools.length === 0) pools.push(LOWER)

  const all = pools.join('')
  const chars: string[] = []

  // Ensure at least one from each selected pool
  for (const pool of pools) chars.push(pick(pool))
  for (let i = chars.length; i < length; i++) chars.push(pick(all))

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
