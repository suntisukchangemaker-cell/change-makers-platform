import { test, expect } from '@playwright/test'

test.describe('Articles CMS (Phase 6)', () => {
  test('articles page renders heading and create form', async ({ page }) => {
    await page.goto('/articles')
    await expect(page.getByRole('heading', { level: 1, name: /บทความ|articles/i })).toBeVisible()
    await expect(page.getByLabel(/หัวข้อ|title/i)).toBeVisible()
    await expect(page.getByLabel(/ประเภท|type/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /สร้างบทความ|create article/i })).toBeVisible()
  })
})
