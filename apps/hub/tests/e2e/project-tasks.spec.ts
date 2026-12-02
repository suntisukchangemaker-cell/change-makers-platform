import { test, expect } from '@playwright/test'

test.describe('Project Tasks (Phase 3)', () => {
  test('project detail page renders tasks section', async ({ page }) => {
    await page.goto('/projects/00000000-0000-0000-0000-000000000000')
    await expect(page.getByRole('heading', { level: 1, name: /รายละเอียดโครงการ|project/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /งาน|tasks/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /เพิ่มงาน|add task|create task/i })).toBeVisible()
  })
})
