import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/session-setup.ts',
  workers: 2,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.TUVI_TEST_URL ?? 'http://127.0.0.1:3000',
    launchOptions: { executablePath: process.env.TUVI_CHROMIUM_PATH },
    trace: 'retain-on-failure',
  },
})
