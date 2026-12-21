import { defineConfig, devices } from '@playwright/test';

// KAN-170 (IAM-I1): end-to-end staff login against the REAL dev stack
// (admin web AUTH_MODE=laravel -> Kong -> qc-backend). Not part of CI: it needs real
// accounts and reads the reset email from the backend worker log. Run: pnpm test:e2e:dev
// Settings and accounts: e2e-dev/README.md
export default defineConfig({
  testDir: './e2e-dev',
  testMatch: '**/*.spec.ts', // *.test.ts there are Vitest unit tests of the helpers
  // One flow after another: they share real accounts and the backend's login limits.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-dev' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'https://admin.130-210-93-66.sslip.io',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
