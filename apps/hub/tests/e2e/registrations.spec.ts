import { test, expect } from '@playwright/test'

test.describe('Registrations approval desk (Phase 5)', () => {
  test('registrations page renders heading and approval controls', async ({ page }) => {
    await page.goto('/registrations')
    await expect(page.getByRole('heading', { level: 1, name: /ลงทะเบียน|registrations/i })).toBeVisible()
    await expect(page.getByText(/รออนุมัติ|pending/i)).toBeVisible()
  })
})
