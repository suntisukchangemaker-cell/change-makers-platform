import { test, expect } from '@playwright/test'

test.describe('Campaign cards + seat indicators (Phase 6)', () => {
  test('home shows campaign seat indicators and pricing', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/ไม่จำกัดที่นั่ง|เหลือ \d+ ที่นั่ง/).first()).toBeVisible()
    await expect(page.getByText(/ฟรี|บาท/).first()).toBeVisible()
  })
})
