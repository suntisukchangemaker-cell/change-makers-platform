import { test, expect } from '@playwright/test'

test.describe('Project Threads (Phase 3)', () => {
  test('project detail page renders threads section', async ({ page }) => {
    await page.goto('/projects/00000000-0000-0000-0000-000000000000')
    await expect(page.getByRole('heading', { name: /กระทู้|threads/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /สร้างกระทู้|create thread/i })).toBeVisible()
  })
})
