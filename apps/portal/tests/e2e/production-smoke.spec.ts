import { test, expect } from '@playwright/test'

test.describe('Production smoke (read-only)', () => {
  test('portal home responds and renders main content', async ({ page }) => {
    const res = await page.goto('/')
    expect(res?.status()).toBeLessThan(400)
    await expect(page.locator('body')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  })
})
