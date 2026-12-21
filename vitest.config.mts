import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Unit and component tests (KAN-59). Playwright smoke tests live in e2e/ and run separately.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    // e2e-dev/*.test.ts: helpers of the dev end-to-end test (KAN-170); its *.spec.ts run in Playwright.
    include: ['src/**/*.test.{ts,tsx}', 'e2e-dev/**/*.test.ts'],
    env: {
      // Test-only value so token signing works in unit tests; not a real secret.
      AUTH_SESSION_SECRET: 'unit-test-secret-unit-test-secret-0000'
    }
  }
});
