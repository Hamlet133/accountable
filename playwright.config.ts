import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/build.ts',
  // Each file has a backend and a database of its own, so files run side by side. Inside a file, tests run in order.
  fullyParallel: false,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  forbidOnly: !!process.env.CI,
  use: {
    // A step that can't happen fails soon, instead of holding up the rest.
    channel: 'chrome',
    actionTimeout: 7_000,
    navigationTimeout: 15_000,
    viewport: { width: 1280, height: 720 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
})
