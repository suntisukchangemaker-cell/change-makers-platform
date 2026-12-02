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

  test('KeePass XML preview shows commit button', async ({ page }) => {
    await page.goto('/vault')
    const xml = `<?xml version="1.0"?><KeePassFile><Root><Group><Name>Root</Name><Group><Name>Team</Name><Entry><String><Key>Title</Key><Value>GH</Value></String></Entry></Group></Group></Root></KeePassFile>`
    await page.locator('input[type="file"][accept=".xml,.kdbx"]').setInputFiles({ name: 'test.xml', mimeType: 'text/xml', buffer: Buffer.from(xml) })
    await expect(page.getByText('Team')).toBeVisible()
    await expect(page.getByRole('button', { name: /นำเข้าเข้าคลัง|commit import/i })).toBeVisible()
  })

  test('vault page exports KeePass XML', async ({ page }) => {
    await page.goto('/vault')
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /ส่งออก KeePass XML|export.*xml/i }).click(),
    ])
    expect(download.suggestedFilename()).toMatch(/\.xml$/i)
  })
})
