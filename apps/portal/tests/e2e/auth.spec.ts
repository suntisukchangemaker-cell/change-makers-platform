import { test, expect } from '@playwright/test'

const SUPABASE_URL = 'https://yfirbvtbhddfdipnvpix.supabase.co'
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmaXJidnRiaGRkZmRpcG52cGl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NjA2Mjk0MCwiZXhwIjoyMTExNjM4OTQwfQ.U6ZtMwfHl1hx2R4bYKKaqhNRCVb-rW_8rpYs6T3Q6wo'

const TEST_EMAIL = `e2e-auth-${Date.now()}@gmail.com`
const TEST_PASSWORD = 'TestPass123!'

async function adminCreateUser() {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: { accountType: 'customer', displayName: 'E2E Test' },
    }),
  })
  if (!res.ok) throw new Error(`admin create failed: ${res.status} ${await res.text()}`)
  return await res.json()
}

async function adminDeleteUser(userId: string) {
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE',
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
  })
}

test.describe('Auth flow (E2E)', () => {
  let userId: string

  test.beforeAll(async () => {
    const u = await adminCreateUser()
    userId = u.id
  })

  test.afterAll(async () => {
    if (userId) await adminDeleteUser(userId)
  })

  test('home page shows login button', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /เข้าสู่ระบบ/ })).toBeVisible()
  })

  test('login button opens dropdown with Email/Google/LINE', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /เข้าสู่ระบบ/ }).click()
    await expect(page.getByText('Email / Password')).toBeVisible()
    await expect(page.getByText('Google')).toBeVisible()
    await expect(page.getByText('LINE')).toBeVisible()
  })

  test('login page renders form', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /login/i })).toBeVisible()
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.locator('form').getByRole('button', { name: /^login$/i })).toBeVisible()
  })

  test('signup page renders form', async ({ page }) => {
    await page.goto('/signup')
    await expect(page.getByRole('heading', { name: /sign up/i })).toBeVisible()
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.locator('form').getByRole('button', { name: /^sign up$/i })).toBeVisible()
  })

  test('signin with valid credentials redirects to home', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#email').fill(TEST_EMAIL)
    await page.locator('#password').fill(TEST_PASSWORD)
    await page.locator('form').getByRole('button', { name: /^login$/i }).click()
    await expect(page).toHaveURL('/', { timeout: 10000 })
    await expect(page.getByRole('button', { name: /ออกจากระบบ/ })).toBeVisible()
  })

  test('signout returns to guest menu', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#email').fill(TEST_EMAIL)
    await page.locator('#password').fill(TEST_PASSWORD)
    await page.locator('form').getByRole('button', { name: /^login$/i }).click()
    await expect(page).toHaveURL('/', { timeout: 10000 })
    await page.getByRole('button', { name: /ออกจากระบบ/ }).click()
    await expect(page.getByRole('button', { name: /เข้าสู่ระบบ/ })).toBeVisible()
  })

  test('signin with invalid credentials shows error', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#email').fill('nobody@example.com')
    await page.locator('#password').fill('wrongpassword')
    await page.locator('form').getByRole('button', { name: /^login$/i }).click()
    await expect(page.getByText(/invalid|error|credentials/i)).toBeVisible({ timeout: 10000 })
  })

  test('signup password input has minlength 8', async ({ page }) => {
    await page.goto('/signup')
    const pw = page.locator('#password')
    const minLen = await pw.evaluate((el: HTMLInputElement) => el.minLength)
    expect(minLen).toBe(8)
  })
})