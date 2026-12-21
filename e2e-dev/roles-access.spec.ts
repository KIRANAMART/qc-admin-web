// KAN-172 (IAM-I3): roles, permissions and access scope end to end on dev.
// Three real roles sign in to the admin web (AUTH_MODE=laravel -> Kong -> qc-backend):
// each sees only its menus, gets the 403 page elsewhere, and the city head sees only its
// city's staff users (another city's user is "not found", nothing leaks).
// Data: two staff users "Scope Alpha" (city A) and "Scope Beta" (city B), created once by the
// super admin through the real API and reused on later runs (staff users are never deleted).
import { expect, test, type Page } from '@playwright/test';
import { devEnv } from './dev-env';

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

const ALPHA = { name: 'Scope Alpha', email: 'e2e-scope-a@kiranamart.test' };
const BETA = { name: 'Scope Beta', email: 'e2e-scope-b@kiranamart.test' };
/** The name cell of a user row (the Edit cell also contains the name). */
const userCell = (page: Page, user: { name: string; email: string }) =>
  page.getByRole('cell', { name: `${user.name} ${user.email}` });

const sidebarModules = (page: Page) =>
  page.locator('[data-sidebar="sidebar"] [data-sidebar="menu-button"]').allInnerTexts();

async function expectForbidden(page: Page, path: string, needs: string) {
  const res = await page.goto(path);
  expect(res?.status(), path).toBe(403);
  await expect(page.getByText('You don’t have access to this page')).toBeVisible();
  await expect(page.getByTestId('forbidden-details')).toContainText(`Needs: ${needs}`);
}

interface StaffRow {
  id: string;
  email: string;
}

/** Finds or creates a staff user with a city scope, as the signed-in super admin (same-origin BFF). */
async function ensureScopedUser(page: Page, name: string, email: string, city: string) {
  return page.evaluate(
    async ({ name, email, city }) => {
      const list = await fetch(`/api/backend/admin/v1/access/users?q=${encodeURIComponent(email)}`);
      if (!list.ok) throw new Error(`list staff users: ${list.status}`);
      const found = ((await list.json()) as { data: StaffRow[] }).data.find(
        (row) => row.email === email
      );
      if (found) return found.id;
      const created = await fetch('/api/backend/admin/v1/access/users', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, scope: { level: 'city', city_ids: [city] } })
      });
      if (!created.ok)
        throw new Error(`create ${email}: ${created.status} ${await created.text()}`);
      return ((await created.json()) as { data: StaffRow }).data.id;
    },
    { name, email, city }
  );
}

test.describe.serial('roles and access scope on dev (KAN-172)', () => {
  let betaId = '';

  test('super admin sees every R1 module and can manage roles', async ({ page }) => {
    const admin = devEnv.staff();
    const roles = devEnv.roles();
    await signIn(page, admin.identifier, admin.password);

    const modules = await sidebarModules(page);
    expect(modules).toEqual(
      expect.arrayContaining(['Orders', 'Finance', 'Access Control', 'System Settings', 'Support'])
    );
    expect((await page.goto('/dashboard/access/roles/new'))?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'New role' })).toBeVisible();

    await ensureScopedUser(page, ALPHA.name, ALPHA.email, roles.cityA);
    betaId = await ensureScopedUser(page, BETA.name, BETA.email, roles.cityB);

    // Super admin (all cities) sees both.
    await page.goto('/dashboard/access/users?q=e2e-scope');
    await expect(userCell(page, ALPHA)).toBeVisible();
    await expect(userCell(page, BETA)).toBeVisible();
  });

  test('city head: own menus, 403 elsewhere, only its city in the staff list', async ({ page }) => {
    const { cityHead } = devEnv.roles();
    await signIn(page, cityHead.identifier, cityHead.password);

    const modules = await sidebarModules(page);
    expect(modules).toEqual(expect.arrayContaining(['Orders', 'Inventory', 'Access Control']));
    expect(modules).not.toContain('Finance');
    expect(modules).not.toContain('System Settings');
    expect(modules).not.toContain('Catalog');

    await expectForbidden(page, '/dashboard/finance/transactions', 'finance.transactions');
    await expectForbidden(page, '/dashboard/access/roles/new', 'access.roles.create');
    await expect(page.getByTestId('forbidden-details')).toContainText('City head');

    // Scoped list: city A's user only, never city B's or the platform-wide accounts.
    await page.goto('/dashboard/access/users?q=e2e-scope');
    await expect(userCell(page, ALPHA)).toBeVisible();
    await expect(userCell(page, BETA)).toHaveCount(0);
    await expect(page.getByRole('row')).toHaveCount(2); // header + Scope Alpha

    // Another city's record opened by URL: same "not found" as a missing one.
    expect(betaId).not.toBe('');
    await page.goto(`/dashboard/access/users/${betaId}`);
    await expect(page.getByRole('heading', { name: 'Staff user not found' })).toBeVisible();
  });

  test('support: support and read-only orders, 403 on access control', async ({ page }) => {
    const { support } = devEnv.roles();
    await signIn(page, support.identifier, support.password);

    const modules = await sidebarModules(page);
    expect(modules).toEqual(expect.arrayContaining(['Support', 'Orders', 'Customers']));
    for (const hidden of ['Access Control', 'Finance', 'Inventory', 'System Settings'])
      expect(modules).not.toContain(hidden);

    expect((await page.goto('/dashboard/support/tickets'))?.status()).toBe(200);
    await expectForbidden(page, '/dashboard/access/users', 'access.users');
    await expectForbidden(page, '/dashboard/finance/transactions', 'finance.transactions');
  });
});
