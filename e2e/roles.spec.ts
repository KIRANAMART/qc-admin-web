import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { adminCookies } from './helpers/admin-session';

// KAN-166 (IAM-F3): roles list, role editor, duplicate, and 403 for missing permissions,
// against a faked /admin/v1 (no backend in CI).
const API = '**/api/backend/admin/v1';
const CITY_HEAD = 'city_head@kiranamart.local';
const SUPPORT = 'support_agent@kiranamart.local';

const role = (id: string, name: string, isSystem: boolean, usersCount: number) => ({
  id,
  code: id,
  name,
  description: `${name} description`,
  is_system: isSystem,
  scope_level: 'city',
  users_count: usersCount,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-19T10:00:00Z'
});
const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'];
const catalog = [
  {
    key: 'orders',
    title: 'Orders',
    actions: ACTIONS,
    entries: ['list', 'refund'].map((key) => ({
      key,
      title: key === 'list' ? 'All Orders' : 'Refund',
      permissions: ACTIONS.map((a) => `orders.${key}.${a}`)
    }))
  }
];

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

test('super admin opens a system role read only, duplicates it and creates a role', async ({
  browser,
  context,
  page
}) => {
  let created: unknown;
  const store = { ...role('s1', 'Store manager', true, 18), permissions: ['orders.list.view'] };
  await page.route(`${API}/access/roles`, (route) =>
    route.request().method() === 'POST'
      ? ((created = route.request().postDataJSON()),
        route.fulfill({
          status: 201,
          json: { data: { ...role('r9', 'Store manager (copy)', false, 0), permissions: [] } }
        }))
      : route.fulfill({ json: { data: [role('c1', 'Pricing analyst', false, 0), store] } })
  );
  await page.route(`${API}/access/roles/s1`, (route) => route.fulfill({ json: { data: store } }));
  await page.route(`${API}/access/roles/r9`, (route) =>
    route.fulfill({
      json: {
        data: {
          ...role('r9', 'Store manager (copy)', false, 0),
          permissions: ['orders.list.view', 'orders.refund.view']
        }
      }
    })
  );
  await page.route(`${API}/access/permissions`, (route) =>
    route.fulfill({ json: { data: catalog } })
  );

  await context.addCookies(await adminCookies(browser));
  await page.goto('/dashboard/access/roles');
  const table = page.getByRole('table', { name: 'Roles' });
  await expect(table.getByRole('link', { name: 'Store manager', exact: true })).toBeVisible();
  await expect(page.getByText('2 roles (1 system, 1 custom)')).toBeVisible();

  await table.getByRole('link', { name: 'Store manager', exact: true }).click();
  await expect(page.getByText(/System roles come with the platform/)).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /^Orders View/ })).toHaveAttribute(
    'aria-disabled',
    'true'
  );

  await page.getByRole('link', { name: 'Duplicate to customise' }).click();
  await expect(page).toHaveURL(/\/roles\/new\?from=s1$/);
  await expect(page.getByLabel(/Role name/)).toHaveValue('Store manager (copy)');
  await page.getByRole('button', { name: 'Orders (2)' }).click();
  await page.getByRole('checkbox', { name: 'Orders / Refund View' }).click();
  await page.getByRole('button', { name: 'Create role' }).click();

  await expect(page).toHaveURL(/\/dashboard\/access\/roles\/r9$/);
  expect(created).toEqual({
    name: 'Store manager (copy)',
    description: 'Store manager description',
    scope_level: 'city',
    permissions: ['orders.list.view', 'orders.refund.view']
  });
});

test('city head sees roles read only and gets 403 on New role', async ({ page }) => {
  await page.route(`${API}/access/roles`, (route) =>
    route.fulfill({ json: { data: [role('s1', 'Store manager', true, 3)] } })
  );
  await login(page, CITY_HEAD);
  await page.goto('/dashboard/access/roles');
  await expect(page.getByRole('link', { name: 'Store manager', exact: true })).toBeVisible();
  // The menu item is there.
  const sidebar = page.locator('[data-sidebar="sidebar"]');
  await sidebar.getByRole('button', { name: 'Access Control' }).click();
  await expect(page.getByRole('menuitem', { name: 'Roles', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: '+ New role' })).toHaveCount(0);

  const res = await page.goto('/dashboard/access/roles/new');
  expect(res?.status()).toBe(403);
  await expect(page.getByText('You don’t have access to this page')).toBeVisible();
  await expect(page.getByTestId('forbidden-details')).toContainText('Needs: access.roles.create');
});

test('a role without Roles has no menu item and gets 403 on the URL', async ({ page }) => {
  await login(page, SUPPORT);
  await expect(
    page.locator('[data-sidebar="sidebar"]').getByText('Roles', { exact: true })
  ).toHaveCount(0);
  const res = await page.goto('/dashboard/access/roles');
  expect(res?.status()).toBe(403);
  await expect(page.getByTestId('forbidden-details')).toContainText('Needs: access.roles');
  await expect(page.getByTestId('forbidden-details')).toContainText('Request id:');
});
