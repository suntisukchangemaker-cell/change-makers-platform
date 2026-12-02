import { test, expect } from '@playwright/test'

test.describe('Projects (Phase 3)', () => {
  test('projects page renders heading and create form', async ({ page }) => {
    await page.goto('/projects')
    await expect(page.getByRole('heading', { level: 1, name: /โครงการ|projects/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /สร้างโครงการ|create project/i })).toBeVisible()
  })
})
