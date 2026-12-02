import { test, expect } from '@playwright/test'

test.describe('Payment countdown (Phase 5)', () => {
  test('campaign page shows 10-min countdown', async ({ page }) => {
    const expiresAt = new Date(Date.now() + 9 * 60 * 1000).toISOString()
    await page.goto(`/?expiresAt=${encodeURIComponent(expiresAt)}`)
    await expect(page.getByTestId('payment-countdown')).toBeVisible()
    await expect(page.getByTestId('payment-countdown')).toContainText(/\d{2}:\d{2}/)
  })
})
