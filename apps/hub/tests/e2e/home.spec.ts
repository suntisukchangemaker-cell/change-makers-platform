import { test, expect } from '@playwright/test'

test.describe('Hub home (E2E)', () => {
  test('home renders primary heading and navigation', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.locator('body')).toContainText(/Change-Makers|Hub|โครงการ|เข้าสู่ระบบ/i)
  })
})
