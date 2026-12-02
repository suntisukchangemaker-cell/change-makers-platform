import { test, expect } from '@playwright/test'

test.describe('Articles feed (Phase 6)', () => {
  test('home shows articles feed section', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('articles-feed')).toBeVisible()
    await expect(page.getByRole('heading', { name: /ข่าวสารและความคืบหน้า/i })).toBeVisible()
  })
})
