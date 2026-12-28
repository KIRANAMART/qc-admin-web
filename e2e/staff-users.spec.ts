import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { adminCookies } from './helpers/admin-session';

// KAN-165 (IAM-F2): staff users list + create against a faked /admin/v1 (no backend in CI).
const API = '**/api/backend/admin/v1';
const SUPPORT = 'support_agent@kiranamart.local';

const role = {
  id: 'r-city',
  code: 'city_head',
  name: 'City head',
  description: null,
  is_system: true,
  scope_level: 'city',
  users_count: 1,
  created_at: '',
  updated_at: ''
};
const user = (id: string, name: string, status: string) => ({
  id,
  name,
  email: `${id}@kiranamart.in`,
  phone: '+919876543210',
  status,
  last_login_at: null,
  invited_at: '2026-12-20T10:00:00Z',
  deactivated_at: null,
  deactivation_reason: null,
  roles: [{ id: role.id, code: role.code, name: role.name }],
  scope: { level: 'city', city_ids: ['blr'], store_ids: [] },
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z'
});

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

test('super admin lists, filters and creates a staff user (IAM-W2.1, W2.2)', async ({
  browser,
  context,
  page
}) => {
  const listQueries: URLSearchParams[] = [];
  let created: unknown;
  await page.route(`${API}/access/roles`, (route) => route.fulfill({ json: { data: [role] } }));
  await page.route(`${API}/access/users?*`, (route) => {
    const query = new URL(route.request().url()).searchParams;
    listQueries.push(query);
    const rows = query.get('status') === 'invited' ? [] : [user('u1', 'Priya Sharma', 'active')];
    return route.fulfill({ json: { data: rows, meta: { total: rows.length } } });
  });
  await page.route(`${API}/access/users`, (route) => {
    created = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { data: user('u2', 'Ravi Kumar', 'invited') } });
  });
  await page.route(`${API}/access/users/u2`, (route) =>
    route.fulfill({ json: { data: user('u2', 'Ravi Kumar', 'invited') } })
  );

  await context.addCookies(await adminCookies(browser));
  await page.goto('/dashboard/access/users');
  await expect(page.getByRole('heading', { name: 'Staff users' })).toBeVisible();
  const table = page.getByRole('table', { name: 'Staff users' });
  await expect(table.getByRole('link', { name: 'Priya Sharma', exact: true })).toBeVisible();
  // Super admin sees the full number.
  await expect(table.getByText('+91 9876543210')).toBeVisible();

  // Filter by status: kept in the URL, sent to the API, empty state offers Clear filters.
  await page.getByRole('button', { name: 'Status', exact: true }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Invited' }).click();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/status=invited/);
  await expect(page.getByText('No staff users match')).toBeVisible();
  expect(listQueries.at(-1)?.get('status')).toBe('invited');

  // Create
  await page.getByRole('link', { name: '+ Add staff user' }).click();
  await expect(page).toHaveURL(/\/dashboard\/access\/users\/new$/);
  await page.getByLabel(/Full name/).fill('Ravi Kumar');
  await page.getByLabel(/Work email/).fill('Ravi@KiranaMart.in');
  await page.getByLabel(/Mobile/).fill('9123456789');
  await page.getByRole('checkbox', { name: 'City head' }).click();
  await page.getByRole('button', { name: 'Create and send invite' }).click();

  await expect(page).toHaveURL(/\/dashboard\/access\/users\/u2$/);
  await expect(page.getByRole('heading', { name: 'Ravi Kumar' })).toBeVisible();
  await expect(page.getByText('Staff user created. Invite sent to u2@kiranamart.in')).toBeVisible();
  expect(created).toEqual({
    name: 'Ravi Kumar',
    email: 'ravi@kiranamart.in',
    phone: '+919123456789',
    role_ids: ['r-city']
  });
});

test('a role without the permission gets 403 and no sidebar link', async ({ page }) => {
  await login(page, SUPPORT);
  await expect(page.locator('[data-sidebar="sidebar"]').getByText('Staff Users')).toHaveCount(0);
  const res = await page.goto('/dashboard/access/users/new');
  expect(res?.status()).toBe(403);
});
