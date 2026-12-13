import { expect, test } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';

test.describe('admin auth smoke', () => {
  test('unauthenticated visitor is sent to /login', async ({ page }) => {
    await page.goto('/dashboard/orders');
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Forders$/);
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('health check is public and never cached (Docker/Kubernetes probe, KAN-60)', async ({
    request
  }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
    expect(res.headers()['cache-control']).toBe('no-store');
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  test('API without a session returns 401', async ({ request }) => {
    const res = await request.get('/api/orders');
    expect(res.status()).toBe(401);
  });

  test('wrong password shows an error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email or mobile number').fill(E2E_ADMIN.email);
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Wrong email/mobile or password')).toBeVisible();
  });

  test('login sets httpOnly cookies, keeps localStorage empty, logout clears them', async ({
    page,
    context
  }) => {
    await page.goto('/dashboard/orders');
    await page.getByLabel('Email or mobile number').fill(E2E_ADMIN.email);
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard\/orders$/);

    const auth = (await context.cookies()).filter((c) => c.name.startsWith('qc_admin_'));
    expect(auth.map((c) => c.name).toSorted()).toEqual(['qc_admin_at', 'qc_admin_rt']);
    for (const cookie of auth) {
      expect(cookie.httpOnly).toBe(true);
      expect(cookie.secure).toBe(true);
      expect(cookie.sameSite).toBe('Lax');
    }
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
    expect(await page.evaluate(() => document.cookie)).not.toContain('qc_admin_');

    const res = await page.request.post('/api/auth/logout', {
      headers: { 'content-type': 'application/json', origin: new URL(page.url()).origin },
      data: {}
    });
    expect(res.ok()).toBe(true);
    await page.goto('/dashboard/overview');
    await expect(page).toHaveURL(/\/login/);
  });

  test('login with mobile number works', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email or mobile number').fill(E2E_ADMIN.phone);
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard\/overview$/);
  });
});
