import { test, expect } from '@playwright/test'

test.describe('Portal home (E2E)', () => {
  test('home renders hero, campaign cards, and articles feed', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.getByText(/ไม่จำกัดที่นั่ง|เหลือ \d+ ที่นั่ง/).first()).toBeVisible()
    await expect(page.getByTestId('articles-feed')).toBeVisible()
  })
})
