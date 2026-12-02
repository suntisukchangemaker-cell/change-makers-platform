import { test, expect } from '@playwright/test'

test.describe('Campaigns (Phase 4)', () => {
  test('campaigns page renders heading and create form', async ({ page }) => {
    await page.goto('/campaigns')
    await expect(page.getByRole('heading', { level: 1, name: /แคมเปญ|campaigns/i })).toBeVisible()
    await expect(page.getByLabel(/ชื่อแคมเปญ|campaign name/i)).toBeVisible()
    await expect(page.getByLabel(/รูปแบบที่นั่ง|capacity mode/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /สร้างแคมเปญ|create campaign/i })).toBeVisible()
  })
})
