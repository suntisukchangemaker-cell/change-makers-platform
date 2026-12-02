import { describe, it, expect } from 'vitest'
import { generatePassword } from '../../../../packages/shared/utils/password-generator'

describe('password generator (W3)', () => {
  it('generates password with requested length and character classes', () => {
    const pw = generatePassword({ length: 20, upper: true, lower: true, digits: true, symbols: true })
    expect(pw).toHaveLength(20)
    expect(pw).toMatch(/[A-Z]/)
    expect(pw).toMatch(/[a-z]/)
    expect(pw).toMatch(/[0-9]/)
    expect(pw).toMatch(/[^A-Za-z0-9]/)
  })

  it('respects disabled classes', () => {
    const pw = generatePassword({ length: 16, upper: false, lower: true, digits: true, symbols: false })
    expect(pw).toHaveLength(16)
    expect(pw).not.toMatch(/[A-Z]/)
    expect(pw).not.toMatch(/[^A-Za-z0-9]/)
    expect(pw).toMatch(/[a-z]/)
    expect(pw).toMatch(/[0-9]/)
  })
})
