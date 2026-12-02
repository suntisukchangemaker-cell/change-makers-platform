import { test, expect } from '@playwright/test'

test.describe('Vault home (E2E)', () => {
  test('home renders primary heading and login entry', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /เข้าสู่ระบบ|login/i })).toBeVisible()
  })
})
