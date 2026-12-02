export interface TotpOptions {
  time?: number // ms since epoch
  step?: number // seconds
  digits?: number
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Decode(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[\s=-]+/g, '')
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return new Uint8Array(out)
}

async function hmacSha1(key: Uint8Array, msg: Uint8Array): Promise<Uint8Array> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('Web Crypto not available')
  const k = new Uint8Array(key)
  const m = new Uint8Array(msg)
  const cryptoKey = await subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign'])
  const sig = await subtle.sign('HMAC', cryptoKey, m)
  return new Uint8Array(sig)
}

export async function generateTotp(secretBase32: string, opts: TotpOptions = {}): Promise<string> {
  const time = opts.time ?? Date.now()
  const step = opts.step ?? 30
  const digits = opts.digits ?? 6
  const counter = Math.floor(time / 1000 / step)

  const msg = new Uint8Array(8)
  const view = new DataView(msg.buffer)
  // counter is within safe integer range for JS
  view.setUint32(0, Math.floor(counter / 0x100000000))
  view.setUint32(4, counter >>> 0)

  const key = base32Decode(secretBase32)
  const hmac = await hmacSha1(key, msg)
  const offset = hmac[hmac.length - 1] & 0x0f
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)

  const mod = 10 ** digits
  return String(code % mod).padStart(digits, '0')
}

export function totpRemainingSeconds(time = Date.now(), step = 30): number {
  const elapsed = Math.floor(time / 1000) % step
  return step - elapsed
}
