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
    await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
    await expect(page.getByLabel('Password')).toHaveValue('');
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

    // Without "Remember me" the refresh cookie ends with the browser (no Expires).
    expect(auth.find((c) => c.name === 'qc_admin_rt')?.expires).toBe(-1);

    // Header user menu -> Sign out (IAM-W1.3, no confirm dialog).
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/logged-out$/);
    await expect(page.getByRole('heading', { name: "You've signed out" })).toBeVisible();
    expect((await context.cookies()).filter((c) => c.name.startsWith('qc_admin_'))).toEqual([]);

    await page.goto('/dashboard/overview');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Remember me keeps the session cookie for 30 days', async ({ page, context }) => {
    await page.goto('/login');
    await page.getByLabel('Email or mobile number').fill('finance@kiranamart.local');
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('checkbox', { name: 'Remember me for 30 days' }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard\/overview$/);
    const refresh = (await context.cookies()).find((c) => c.name === 'qc_admin_rt');
    expect(refresh?.expires).toBeGreaterThan(Date.now() / 1000 + 6 * 24 * 3600);
  });

  test('forgot password: link from login, same answer for every email', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await page.getByLabel('Work email').fill('someone@kiranamart.in');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Resend link in/ })).toBeDisabled();
    await page.getByRole('link', { name: 'Back to sign in' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('reset password: expired link and success', async ({ page }) => {
    await page.goto('/reset-password');
    await expect(page.getByRole('heading', { name: 'This link has expired' })).toBeVisible();

    // Mock adapter: token "expired" behaves like a used or old link.
    await page.goto('/reset-password?token=expired');
    await page.getByLabel('New password').fill('Kirana-Secret-1');
    await page.getByLabel('Confirm password').fill('Kirana-Secret-1');
    await page.getByRole('button', { name: 'Save new password' }).click();
    await expect(page.getByRole('heading', { name: 'This link has expired' })).toBeVisible();

    await page.goto('/reset-password?token=mock-token');
    await page.getByLabel('New password').fill('Kirana-Secret-1');
    await page.getByLabel('Confirm password').fill('Kirana-Secret-1');
    await page.getByRole('button', { name: 'Save new password' }).click();
    await expect(page.getByRole('heading', { name: 'Password changed' })).toBeVisible();
  });

  test('set password from an invite (KAN-171): expired invite and success', async ({ page }) => {
    await page.goto('/set-password?token=expired');
    await page.getByLabel('New password').fill('Kirana-Secret-1');
    await page.getByLabel('Confirm password').fill('Kirana-Secret-1');
    await page.getByRole('button', { name: 'Set password' }).click();
    await expect(page.getByRole('heading', { name: 'This invite has expired' })).toBeVisible();

    await page.goto('/set-password?token=mock-token');
    await expect(page.getByRole('heading', { name: 'Set your password' })).toBeVisible();
    await page.getByLabel('New password').fill('Kirana-Secret-1');
    await page.getByLabel('Confirm password').fill('Kirana-Secret-1');
    await page.getByRole('button', { name: 'Set password' }).click();
    await expect(page.getByRole('heading', { name: 'Password set' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to sign in' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('session expired page sends the user back to the page they were on', async ({ page }) => {
    await page.goto('/session-expired?next=%2Fdashboard%2Forders');
    await expect(page.getByRole('heading', { name: 'Your session has ended' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in again' })).toHaveAttribute(
      'href',
      '/login?next=%2Fdashboard%2Forders'
    );
    // Off-site next is ignored (no open redirect).
    await page.goto('/session-expired?next=https%3A%2F%2Fevil.example');
    await expect(page.getByRole('link', { name: 'Sign in again' })).toHaveAttribute(
      'href',
      '/login?next=%2Fdashboard%2Foverview'
    );
  });

  test('login with mobile number works', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email or mobile number').fill(E2E_ADMIN.phone);
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard\/overview$/);
  });
});
