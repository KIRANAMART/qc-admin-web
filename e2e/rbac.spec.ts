import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';

// KAN-57: permission-aware sidebar, 403 on forbidden URLs, R2 behind a flag,
// and the proxy's security headers and login rate limit.

const STORE_MANAGER = 'store_manager@kiranamart.local';

async function login(page: Page, identifier: string, next = '/dashboard/overview') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/\//g, '\\/')}$`));
}

const sidebarModules = (page: Page) =>
  page.locator('[data-sidebar="sidebar"] [data-sidebar="menu-button"]').allInnerTexts();

test('a store manager sees fewer modules than a super admin (AC 2)', async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  await login(admin, E2E_ADMIN.email);
  const store = await (await browser.newContext()).newPage();
  await login(store, STORE_MANAGER);

  const adminModules = await sidebarModules(admin);
  const storeModules = await sidebarModules(store);
  expect(adminModules).toEqual(expect.arrayContaining(['Orders', 'Finance', 'Access Control']));
  expect(storeModules).toEqual(expect.arrayContaining(['Orders', 'Inventory']));
  expect(storeModules).not.toContain('Finance');
  expect(storeModules.length).toBeLessThan(adminModules.length);
  // R2 modules stay hidden while FEATURE_R2 is off
  expect(adminModules).not.toContain('Delivery');
});

test('a forbidden URL opened directly returns the 403 page (AC 3)', async ({ page }) => {
  await login(page, STORE_MANAGER);
  const res = await page.goto('/dashboard/finance/transactions');
  expect(res?.status()).toBe(403);
  await expect(page.getByText('You don’t have access to this page')).toBeVisible();
});

test('allowed placeholder pages render, unknown and R2 pages are 404', async ({ page }) => {
  await login(page, STORE_MANAGER);
  const allowed = await page.goto('/dashboard/inventory/batches');
  expect(allowed?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Batches and Expiry' })).toBeVisible();
  await expect(page.getByText('Coming soon')).toBeVisible();

  expect((await page.goto('/dashboard/no-such-page'))?.status()).toBe(404);
  expect((await page.goto('/dashboard/delivery/riders'))?.status()).toBe(404);
});

test('responses carry security headers and a request id', async ({ request }) => {
  const res = await request.get('/login');
  const headers = res.headers();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
});

test('login is rate limited per account: 429 with Retry-After', async ({ request, baseURL }) => {
  const attempt = () =>
    request.post('/api/auth/login', {
      headers: { 'content-type': 'application/json', origin: baseURL! },
      data: { identifier: 'rate-limit-test@kiranamart.local', password: 'wrong-password-123' }
    });
  for (let i = 0; i < 5; i++) expect((await attempt()).status()).toBe(401);
  const blocked = await attempt();
  expect(blocked.status()).toBe(429);
  expect(Number(blocked.headers()['retry-after'])).toBeGreaterThan(0);
});
