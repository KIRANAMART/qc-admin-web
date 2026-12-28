import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { adminCookies } from './helpers/admin-session';

// KAN-167 (IAM-F4): audit log list, URL filters and the entry drawer against a faked /admin/v1.
// Super admin signs in with the mobile number so the email's login limit isn't shared.
const API = '**/api/backend/admin/v1';
const SUPPORT = 'support_agent@kiranamart.local';

const entry = (
  id: string,
  action: string,
  subjectType: string,
  subjectId: string,
  changes = {}
) => ({
  id,
  created_at: '2026-12-21T03:42:31Z',
  actor: { id: 'u-anish', name: 'Anish Rai', email: 'an***@kiranamart.in' },
  module: 'identity',
  action,
  subject_type: subjectType,
  subject_id: subjectId,
  changes,
  reason: null,
  city_id: null,
  store_id: null,
  ip_address: '49.36.12.8',
  user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36',
  request_id: 'req-7c2e-91ab'
});
const changed = entry('e1', 'staff_user.access_changed', 'staff_user', 'u-ravi', {
  roles: { from: ['Store manager'], to: ['City head'] }
});
const created = entry('e2', 'role.created', 'role', 'r-pricing', {
  name: { from: null, to: 'Pricing analyst' }
});
const page_ = (data: unknown[]) => ({
  data,
  links: { first: null, last: null, prev: null, next: null },
  meta: { path: '', per_page: 50, next_cursor: 'c2', prev_cursor: null }
});

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

test('super admin filters the audit log and shares an open entry (IAM-W4.1, W4.2)', async ({
  browser,
  page
}) => {
  const queries: URLSearchParams[] = [];
  await page.route(`${API}/access/users?*`, (route) =>
    route.fulfill({ json: { data: [{ id: 'u-anish', name: 'Anish Rai' }], meta: {} } })
  );
  await page.route(`${API}/access/audit-log?*`, (route) => {
    queries.push(new URL(route.request().url()).searchParams);
    return route.fulfill({ json: page_([changed, created]) });
  });
  await page.route(`${API}/access/audit-log/e1`, (route) =>
    route.fulfill({ json: { data: changed } })
  );

  await page.context().addCookies(await adminCookies(browser));
  await page.goto('/dashboard/access/audit');
  await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible();
  const table = page.getByRole('table', { name: 'Audit log' });
  await expect(table.getByRole('button', { name: 'Staff user · u-ravi' })).toBeVisible();
  await expect(table.getByText('Role changed')).toBeVisible();

  // Module filter goes to the URL and the API, paging starts again.
  await page.getByRole('combobox', { name: 'Module' }).click();
  await page.getByRole('option', { name: 'IAM' }).click();
  await expect(page).toHaveURL(/module=identity/);
  await expect.poll(() => queries.at(-1)?.get('module')).toBe('identity');

  // Open a row: the drawer shows before / after and the URL can be shared.
  await table.getByRole('button', { name: 'Staff user · u-ravi' }).click();
  await expect(page).toHaveURL(/entry=e1/);
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByText('Chrome 131 on Windows')).toBeVisible();
  await expect(drawer.getByRole('cell', { name: 'Store manager' })).toBeVisible();
  await expect(drawer.getByRole('cell', { name: 'City head' })).toBeVisible();

  const shared = page.url();
  await page.goto(shared);
  await expect(page.getByRole('dialog').getByText('req-7c2e-91ab')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Module', includeHidden: true })).toContainText(
    'IAM'
  );

  await page.keyboard.press('Escape');
  await expect(page).not.toHaveURL(/entry=/);
  await expect(page).toHaveURL(/module=identity/);
});

test('support agent without audit.view gets the 403 page', async ({ page }) => {
  await login(page, SUPPORT);
  await page.goto('/dashboard/access/audit');
  await expect(page.getByText('You don’t have access to this page')).toBeVisible();
});
