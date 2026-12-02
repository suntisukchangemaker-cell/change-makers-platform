import { test, expect } from '@playwright/test'

test.describe('Vault (Phase 7)', () => {
  test('vault page renders heading and create folder form', async ({ page }) => {
    await page.goto('/vault')
    await expect(page.getByRole('heading', { level: 1, name: /vault|คลังรหัสผ่าน/i })).toBeVisible()
    await expect(page.getByLabel(/ชื่อโฟลเดอร์|folder name/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /สร้างโฟลเดอร์|create folder/i })).toBeVisible()
  })

  test('vault page shows password generator', async ({ page }) => {
    await page.goto('/vault')
    await expect(page.getByRole('heading', { name: /ตัวสร้างรหัสผ่าน|password generator/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /สร้างรหัสผ่าน|generate password/i })).toBeVisible()
  })

  test('vault page shows TOTP', async ({ page }) => {
    await page.goto('/vault')
    await expect(page.getByRole('heading', { name: /TOTP/i })).toBeVisible()
    await expect(page.getByLabel(/secret|รหัสลับ/i)).toBeVisible()
  })

  test('vault page shows folder permissions controls', async ({ page }) => {
    await page.goto('/vault')
    await expect(page.getByRole('heading', { name: /สิทธิ์|permissions/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /เพิ่มสิทธิ์|add permission|share/i })).toBeVisible()
  })

  test('vault page shows KeePass import preview', async ({ page }) => {
    await page.goto('/vault')
    await expect(page.getByRole('heading', { name: /import|นำเข้า/i })).toBeVisible()
    await expect(page.getByText(/keepass|\.xml|\.kdbx/i).first()).toBeVisible()
  })
})
