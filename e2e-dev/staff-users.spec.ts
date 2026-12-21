// KAN-171 (IAM-I2): staff users end to end on dev.
// Admin web screens (IAM-F2) -> Kong -> qc-backend /admin/v1/access/users (IAM-B2) + invite email.
// Every run creates one new staff user (e2e-invite-<time>@kiranamart.test) and leaves it
// deactivated: staff users are never hard-deleted.
import { expect, test, type Page } from '@playwright/test';
import { currentMailLink, devEnv, waitForMailLink } from './dev-env';

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

test('create user -> invite email -> set password -> sign in -> deactivate signs out and blocks sign-in', async ({
  browser,
  page
}) => {
  test.setTimeout(180_000);
  const admin = devEnv.staff();
  const stamp = Date.now();
  // Names allow letters only (IAM-W2.2), so the run's time becomes letters: 0 -> a ... 9 -> j.
  const tag = String(stamp)
    .slice(-6)
    .replace(/\d/g, (d) => String.fromCharCode(97 + Number(d)));
  const name = `Invite Test ${tag}`;
  const email = `e2e-invite-${stamp}@kiranamart.test`;
  const mobile = `9${String(stamp).slice(-9)}`;
  const password = `E2e-Invite-${stamp}`;
  const seen = currentMailLink('set-password');
  const statusBadge = (page: Page, status: string) =>
    page.locator('[data-slot="badge"]').getByText(status, { exact: true });

  // 1. Admin creates the user with the real form; the backend answers with real data.
  await signIn(page, admin.identifier, admin.password);
  await page.goto('/dashboard/access/users/new');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Mobile (+91)').fill(mobile);
  await page.getByRole('checkbox', { name: /^Support/ }).check();
  await page.getByRole('button', { name: 'Create and send invite' }).click();
  await expect(page).toHaveURL(/\/dashboard\/access\/users\/[0-9a-z]{26}$/);
  const detailUrl = page.url();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(statusBadge(page, 'Invited')).toBeVisible();

  // The list shows it too (search goes to the backend).
  await page.goto(`/dashboard/access/users?q=${stamp}`);
  await expect(page.getByRole('cell', { name: `${name} ${email}` })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(2); // header + this user only

  // 2. Invite email (MAIL_MAILER=log on dev: read from the worker log).
  const link = new URL(await waitForMailLink('set-password', seen));
  expect(link.pathname).toBe('/set-password');

  // 3. The new user sets a password in their own browser and signs in.
  const invitee = await browser.newContext();
  const userPage = await invitee.newPage();
  await userPage.goto(`${link.pathname}${link.search}`);
  await expect(userPage.getByRole('heading', { name: 'Set your password' })).toBeVisible();
  await userPage.getByLabel('New password').fill(password);
  await userPage.getByLabel('Confirm password').fill(password);
  await userPage.getByRole('button', { name: 'Set password' }).click();
  await expect(userPage.getByRole('heading', { name: 'Password set' })).toBeVisible();
  await signIn(userPage, email, password);

  // Admin sees them active now.
  await page.goto(detailUrl);
  await expect(statusBadge(page, 'Active')).toBeVisible();

  // 4. Admin deactivates: every session of the user ends at once.
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await page.getByLabel(/Reason/).fill('E2E run finished');
  await page.getByRole('button', { name: 'Deactivate' }).last().click();
  await expect(page.getByText(/Reason: E2E run finished/)).toBeVisible();

  // The user's still-valid access cookie no longer works: next page = signed out.
  await userPage.goto('/dashboard/overview');
  await expect(userPage).toHaveURL(/\/(login|session-expired)/);
  expect((await userPage.request.get('/api/auth/me')).status()).toBe(401);

  // 5. And can't sign in again (same message as a wrong password, nothing leaks).
  await userPage.goto('/login');
  await userPage.getByLabel('Email or mobile number').fill(email);
  await userPage.getByLabel('Password').fill(password);
  await userPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(userPage.getByText('Email or password is incorrect.')).toBeVisible();
  await invitee.close();
});
