import { defineConfig, devices } from '@playwright/test';

// Smoke tests against a production build (KAN-59). Run: pnpm test:e2e
const PORT = 3100;

export const E2E_ADMIN = {
  email: 'admin@kiranamart.local',
  phone: '9876543210',
  // Throwaway value for the mock adapter in tests only; never a real credential.
  password: 'e2e-mock-only-pass'
};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // CI builds in an earlier step; locally this builds first.
    command: process.env.CI
      ? `pnpm exec next start -p ${PORT}`
      : `pnpm build && pnpm exec next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      AUTH_MODE: 'mock',
      // Nothing listens here, so the backend proxy test gets a predictable 502 (KAN-58).
      ADMIN_API_URL: 'http://127.0.0.1:9',
      APP_ENV: 'test',
      // Fixed here so a local .env.local with FEATURE_R2=true can't change what the RBAC tests expect.
      FEATURE_R2: 'false',
      // The drawn map, so the store form is tested with a pin and without a Google key (KAN-264).
      MAP_PROVIDER: 'fake',
      // Every spec signs in from the same IP; the per-account limit (5/min) is still tested in rbac.spec.ts.
      LOGIN_RATE_LIMIT_PER_IP: '200',
      AUTH_SESSION_SECRET: 'e2e-test-secret-e2e-test-secret-000000',
      MOCK_ADMIN_EMAIL: E2E_ADMIN.email,
      MOCK_ADMIN_PHONE: E2E_ADMIN.phone,
      MOCK_ADMIN_PASSWORD: E2E_ADMIN.password
    }
  }
});
