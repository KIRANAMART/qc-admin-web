import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';

// KAN-263 (STR-F1): cities list, create and go live against a faked /admin/v1 (no backend in CI).
const API = '**/api/backend/admin/v1';
const ADMIN = 'admin@kiranamart.local';
const CITY_HEAD = 'city_head@kiranamart.local';
const SUPPORT = 'support_agent@kiranamart.local';

const city = (id: string, name: string, state: string, code: string, more: object = {}) => ({
  id,
  name,
  state,
  code,
  status: 'coming_soon',
  expected_launch_on: null,
  latitude: 18.5204,
  longitude: 73.8567,
  stores: { open: 1, total: 2 },
  can_go_live: true,
  code_locked: true,
  city_heads: [],
  version: 3,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-17T04:45:00Z',
  ...more
});
const pune = city('pnq', 'Pune', 'Maharashtra', 'PNQ');
const bengaluru = city('blr', 'Bengaluru', 'Karnataka', 'BLR', { status: 'live' });

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** List, create and update; returns what was sent. */
async function fakeCities(page: Page) {
  const sent: { created?: unknown; updated?: unknown } = {};
  await page.route(`${API}/stores/cities?*`, (route) => {
    const query = new URL(route.request().url()).searchParams;
    const rows = [bengaluru, pune].filter(
      (c) =>
        c.name.toLowerCase().includes((query.get('search') ?? '').toLowerCase()) &&
        (!query.get('status') || c.status === query.get('status'))
    );
    return route.fulfill({ json: { data: rows, meta: { total: rows.length } } });
  });
  await page.route(`${API}/stores/cities`, (route) => {
    sent.created = route.request().postDataJSON();
    return route.fulfill({
      status: 201,
      json: { data: city('ccu', 'Kolkata', 'West Bengal', 'CCU') }
    });
  });
  await page.route(`${API}/stores/cities/pnq`, (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { data: pune } });
    sent.updated = route.request().postDataJSON();
    return route.fulfill({ json: { data: { ...pune, status: 'live', version: 4 } } });
  });
  return sent;
}

test('admin filters the list, adds a city and takes one live (STR-W1.1, W1.2)', async ({
  page
}) => {
  const sent = await fakeCities(page);
  await login(page, ADMIN);
  await page.goto('/dashboard/stores/cities');
  const table = page.getByRole('table', { name: 'Cities' });
  await expect(table.getByRole('link', { name: 'Bengaluru', exact: true })).toBeVisible();
  await expect(page.getByText('2 cities: 1 live, 1 coming soon')).toBeVisible();

  await page.getByLabel('Search cities').fill('surat');
  await expect(page.getByText('No cities match')).toBeVisible();
  await expect(page).toHaveURL(/q=surat/);
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(table.getByRole('link', { name: 'Pune', exact: true })).toBeVisible();

  // Create
  await page.getByRole('link', { name: '+ Add city' }).click();
  await expect(page).toHaveURL(/\/dashboard\/stores\/cities\/new$/);
  await page.getByLabel(/City name/).fill('Kolkata');
  await page.getByRole('combobox', { name: /State/ }).click();
  await page.getByPlaceholder('Search states').fill('west');
  await page.getByRole('option', { name: 'West Bengal' }).click();
  await page.getByLabel(/^Code/).fill('ccu');
  await page.getByLabel(/latitude/).fill('22.5726');
  await page.getByLabel(/longitude/).fill('88.3639');
  await page.getByRole('button', { name: 'Create city' }).click();
  await expect(page).toHaveURL(/\/dashboard\/stores\/cities$/);
  await expect(page.getByText('Kolkata added')).toBeVisible();
  expect(sent.created).toEqual({
    name: 'Kolkata',
    state: 'West Bengal',
    code: 'CCU',
    expected_launch_on: null,
    latitude: 22.5726,
    longitude: 88.3639
  });

  // Go live
  await table.getByRole('link', { name: 'Pune', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Edit Pune' })).toBeVisible();
  await page.getByRole('radio', { name: 'Live' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('dialog')).toContainText('Take Pune live?');
  await page.getByRole('button', { name: 'Go live' }).click();
  await expect(page.getByText('Pune is live')).toBeVisible();
  expect(sent.updated).toMatchObject({ status: 'live', version: 3, name: 'Pune' });
});

test('a city head can edit but not add; support has no Cities page', async ({ page }) => {
  await fakeCities(page);
  await login(page, CITY_HEAD);
  await page.goto('/dashboard/stores/cities');
  await expect(
    page.getByRole('table', { name: 'Cities' }).getByRole('link', { name: 'Pune', exact: true })
  ).toBeVisible();
  await expect(page.getByRole('link', { name: '+ Add city' })).toHaveCount(0);
  expect((await page.goto('/dashboard/stores/cities/new'))?.status()).toBe(403);

  await page.context().clearCookies();
  await login(page, SUPPORT);
  expect((await page.goto('/dashboard/stores/cities'))?.status()).toBe(403);
});
