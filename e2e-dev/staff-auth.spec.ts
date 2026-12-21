// KAN-170 (IAM-I1): staff login and session end to end on dev.
// Browser -> admin web (AUTH_MODE=laravel) -> Kong -> qc-backend /admin/v1/auth (IAM-B1).
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { currentResetLink, devEnv, waitForResetLink } from './dev-env';

const ACCESS = 'qc_admin_at';
const REFRESH = 'qc_admin_rt';

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
  await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible();
}

async function cookie(context: BrowserContext, name: string) {
  return (await context.cookies()).find((c) => c.name === name);
}

test.describe.configure({ mode: 'serial' });

test('wrong password is refused by the real backend', async ({ page }) => {
  const { identifier } = devEnv.staff();
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill('Wrong-password-e2e-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
});

// One login per flow: the backend allows 5 login tries per account per minute.
test('logs in with a real staff user; an expired access token is refreshed silently', async ({
  page,
  context
}) => {
  const { identifier, password } = devEnv.staff();
  await signIn(page, identifier, password);

  // Backend opaque tokens (IAM-B1) in httpOnly cookies only: qcsa_ access, qcsr_ refresh.
  expect((await cookie(context, ACCESS))?.value).toMatch(/^qcsa_/);
  expect((await cookie(context, REFRESH))?.value).toMatch(/^qcsr_/);
  expect(await page.evaluate(() => document.cookie)).not.toContain('qc_admin_');
  // /api/auth/me is answered from the backend /admin/v1/auth/me.
  const me = await page.request.get('/api/auth/me');
  expect(me.status()).toBe(200);
  expect((await me.json()).user.id).toMatch(/^[0-9a-z]{26}$/i);
  const before = {
    access: (await cookie(context, ACCESS))?.value,
    refresh: (await cookie(context, REFRESH))?.value
  };

  // The access cookie lives exactly as long as the 15-minute token. Removing it is what
  // the browser does at minute 15, so this is the same as waiting.
  await context.clearCookies({ name: ACCESS });
  await page.goto('/dashboard/overview');
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
  await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible();

  const after = {
    access: (await cookie(context, ACCESS))?.value,
    refresh: (await cookie(context, REFRESH))?.value
  };
  expect(after.access).toMatch(/^qcsa_/);
  expect(after.access).not.toBe(before.access);
  // Refresh tokens rotate: the old one is dead now.
  expect(after.refresh).not.toBe(before.refresh);

  // Same from inside the page (the 10-minute timer and the 401 handler call this).
  await context.clearCookies({ name: ACCESS });
  const status = await page.evaluate(async () => {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    return res.status;
  });
  expect(status).toBe(200);
  expect((await page.request.get('/api/auth/me')).status()).toBe(200);
});

test('a reused (stolen) refresh token signs the whole session out', async ({ page, context }) => {
  const { identifier, password } = devEnv.staff();
  await signIn(page, identifier, password);
  const stolen = await cookie(context, REFRESH);

  await context.clearCookies({ name: ACCESS });
  await page.goto('/dashboard/overview'); // rotates: `stolen` is now an old token
  await expect(page).toHaveURL(/\/dashboard\/overview$/);

  // Attacker replays the old refresh token -> backend REFRESH_TOKEN_REUSED -> /login.
  await context.clearCookies();
  await context.addCookies([stolen!]);
  await page.goto('/dashboard/overview');
  await expect(page).toHaveURL(/\/login\?next=/);
});

test('sign out ends the session in the backend too', async ({ page, context }) => {
  const { identifier, password } = devEnv.staff();
  await signIn(page, identifier, password);
  const access = await cookie(context, ACCESS);
  const refresh = await cookie(context, REFRESH);

  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/logged-out$/);
  expect((await context.cookies()).filter((c) => c.name.startsWith('qc_admin_'))).toEqual([]);

  // Old tokens put back by hand no longer work: the backend revoked the session.
  await context.addCookies([access!, refresh!]);
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  await context.clearCookies({ name: ACCESS });
  await page.goto('/dashboard/overview');
  await expect(page).toHaveURL(/\/login\?next=/);
});

test('reset password: email link works once, then the new password signs in', async ({ page }) => {
  const email = devEnv.resetEmail();
  const seen = currentResetLink();

  await page.goto('/forgot-password');
  await page.getByLabel('Work email').fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

  const link = new URL(await waitForResetLink(seen));
  expect(link.pathname).toBe('/reset-password');

  // Fresh each run: the backend refuses any of the last 3 passwords.
  const newPassword = `E2e-Reset-${Date.now()}`;
  await page.goto(`${link.pathname}${link.search}`);
  await page.getByLabel('New password').fill(newPassword);
  await page.getByLabel('Confirm password').fill(newPassword);
  await page.getByRole('button', { name: 'Save new password' }).click();
  await expect(page.getByRole('heading', { name: 'Password changed' })).toBeVisible();

  // Single use: the same link is dead now.
  await page.goto(`${link.pathname}${link.search}`);
  await page.getByLabel('New password').fill(`${newPassword}-2`);
  await page.getByLabel('Confirm password').fill(`${newPassword}-2`);
  await page.getByRole('button', { name: 'Save new password' }).click();
  await expect(page.getByRole('heading', { name: 'This link has expired' })).toBeVisible();

  await signIn(page, email, newPassword);
});
