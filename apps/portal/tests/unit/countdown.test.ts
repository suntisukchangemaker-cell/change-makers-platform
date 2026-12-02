import { describe, it, expect } from 'vitest'
import { formatCountdown } from '../../../../packages/shared/utils/countdown'

describe('formatCountdown', () => {
  it('formats mm:ss and clamps at 0', () => {
    expect(formatCountdown(10 * 60 * 1000)).toBe('10:00')
    expect(formatCountdown(61_000)).toBe('01:01')
    expect(formatCountdown(0)).toBe('00:00')
    expect(formatCountdown(-5000)).toBe('00:00')
  })
})
