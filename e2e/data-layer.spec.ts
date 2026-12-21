import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';

// KAN-58: browser -> /api/backend proxy -> backend, TanStack Query error rules.
// Logins use their own role accounts so the per-identifier login limit (5/min) is not shared.
const FINANCE = 'finance@kiranamart.local';
const CATALOG = 'catalog_manager@kiranamart.local';
const HEALTH = '**/api/backend/admin/v1/health';

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

test('backend proxy: 401 without a session, 502 problem+json when the backend is down', async ({
  page,
  request
}) => {
  const anonymous = await request.get('/api/backend/admin/v1/health');
  expect(anonymous.status()).toBe(401);

  await login(page, FINANCE);
  const res = await page.request.get('/api/backend/admin/v1/health');
  expect(res.status()).toBe(502);
  expect(res.headers()['content-type']).toContain('application/problem+json');
  expect(await res.json()).toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
});

test('overview backend card shows data loaded through the typed client (AC 1)', async ({
  page
}) => {
  await page.route(HEALTH, (route) => route.fulfill({ json: { status: 'ok' } }));
  await login(page, FINANCE);
  const card = page.getByTestId('backend-status');
  await expect(card.getByText('Online')).toBeVisible();
  await expect(card.getByText(/Last checked/)).toBeVisible();
});

test('a 401 from the backend logs the user out and shows Session expired (AC 2, IAM-W1.3)', async ({
  page,
  context
}) => {
  await login(page, CATALOG);
  expect((await context.cookies()).some((c) => c.name === 'qc_admin_at')).toBe(true);

  // The backend now rejects the token (e.g. revoked): the next query gets 401.
  await page.route(HEALTH, (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/problem+json',
      json: { status: 401, code: 'UNAUTHENTICATED', detail: 'Token expired' }
    })
  );
  await page.reload();

  await expect(page).toHaveURL(/\/session-expired\?next=%2Fdashboard%2Foverview$/);
  await expect(page.getByRole('heading', { name: 'Your session has ended' })).toBeVisible();
  const names = (await context.cookies()).map((c) => c.name);
  expect(names).not.toContain('qc_admin_at');
  expect(names).not.toContain('qc_admin_rt');
});
