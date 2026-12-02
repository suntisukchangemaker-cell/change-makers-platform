import { defineConfig } from '@playwright/test'

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000'
const isProd = !!process.env.PLAYWRIGHT_BASE_URL

export default defineConfig({
  testDir: './tests/e2e',
  use: { baseURL },
  webServer: isProd ? undefined : {
    command: 'pnpm dev',
    port: 3000,
    reuseExistingServer: true,
  },
})
