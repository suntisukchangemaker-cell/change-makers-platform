import { describe, it, expect } from 'vitest'
import { generateTotp } from '../../../../packages/shared/utils/totp'

describe('TOTP (W3)', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ' // RFC 6238 test secret

  it('generates RFC 6238 vector (6 digits)', async () => {
    expect(await generateTotp(secret, { time: 59_000, digits: 6, step: 30 })).toBe('287082')
  })

  it('generates RFC 6238 vector (8 digits)', async () => {
    expect(await generateTotp(secret, { time: 59_000, digits: 8, step: 30 })).toBe('94287082')
  })
})
