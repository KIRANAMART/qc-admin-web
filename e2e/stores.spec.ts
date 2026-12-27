import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';

// KAN-264 (STR-F2): stores list, create with a map pin, close and open, against a faked /admin/v1.
const API = '**/api/backend/admin/v1';
const ADMIN = 'admin@kiranamart.local';
const OPS_EXECUTIVE = 'ops_executive@kiranamart.local';
const STORE_MANAGER = 'store_manager@kiranamart.local';

const bengaluru = {
  id: 'blr',
  name: 'Bengaluru',
  state: 'Karnataka',
  code: 'BLR',
  status: 'live',
  latitude: 12.9716,
  longitude: 77.5946
};

const store = (more: object = {}) => ({
  id: 's1',
  code: 'BLR-01',
  name: 'Indiranagar',
  city: { id: 'blr', name: 'Bengaluru', status: 'live' },
  type: 'company',
  franchise_partner: null,
  building_street: '22, 100 Feet Road',
  area: 'Indiranagar',
  pincode: '560038',
  landmark: null,
  latitude: 12.9719,
  longitude: 77.6412,
  contact_name: 'Rahul Nair',
  contact_phone: '+919800000001',
  contact_email: null,
  contact_masked: false,
  status: 'open',
  setup: { service_area: true, timings: true },
  can_open: false,
  last_open_in_live_city: false,
  recent_status_changes: [] as object[],
  closed: null,
  created_by: 'Ravi Kumar',
  version: 3,
  created_at: '2026-11-02T10:00:00Z',
  updated_at: '2026-12-17T04:45:00Z',
  ...more
});

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** One open store, plus the one that gets created; returns what was sent. */
async function fakeStores(page: Page) {
  const sent: { created?: unknown; closed?: unknown } = {};
  let current = store();
  const whitefield = store({
    id: 's7',
    code: 'BLR-07',
    name: 'Whitefield',
    status: 'setup',
    setup: { service_area: false, timings: false }
  });
  await page.route(`${API}/stores/cities?*`, (route) =>
    route.fulfill({ json: { data: [bengaluru], meta: { total: 1 } } })
  );
  await page.route(`${API}/stores?*`, (route) => {
    const query = new URL(route.request().url()).searchParams;
    const rows = [current].filter(
      (s) =>
        s.name.toLowerCase().includes((query.get('search') ?? '').toLowerCase()) &&
        (!query.get('status') || s.status === query.get('status'))
    );
    return route.fulfill({ json: { data: rows, meta: { total: rows.length } } });
  });
  await page.route(`${API}/stores`, (route) => {
    sent.created = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { data: whitefield } });
  });
  await page.route(`${API}/stores/s7`, (route) => route.fulfill({ json: { data: whitefield } }));
  await page.route(`${API}/stores/s1`, (route) => route.fulfill({ json: { data: current } }));
  await page.route(`${API}/stores/s1/timings`, (route) =>
    route.fulfill({ json: { data: { hours: null, closures: [], now: null } } })
  );
  await page.route(`${API}/stores/s1/service-area`, (route) =>
    route.fulfill({ json: { data: { area: null, neighbours: [] } } })
  );
  await page.route(`${API}/stores/s1/close`, (route) => {
    sent.closed = route.request().postDataJSON();
    const change = { changed_by: 'Asha', changed_at: '2026-12-22T05:00:00Z', note: null };
    current = store({
      status: 'closed',
      can_open: true,
      recent_status_changes: [{ ...change, status: 'closed', reason: 'bad_weather' }]
    });
    return route.fulfill({ json: { data: current } });
  });
  await page.route(`${API}/stores/s1/open`, (route) => {
    current = store();
    return route.fulfill({ json: { data: current } });
  });
  return sent;
}

test('admin filters the list and adds a store with a map pin (STR-W2.1, W2.2)', async ({
  page
}) => {
  const sent = await fakeStores(page);
  await login(page, ADMIN);
  await page.goto('/dashboard/stores');
  const table = page.getByRole('table', { name: 'Dark stores' });
  await expect(table.getByRole('link', { name: 'Indiranagar' })).toBeVisible();
  await page.getByLabel('Status').first().selectOption('closed');
  await expect(page.getByText('No stores match')).toBeVisible();
  await expect(page).toHaveURL(/status=closed/);
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(table.getByRole('link', { name: 'Indiranagar' })).toBeVisible();

  await page.getByRole('link', { name: '+ Add store' }).click();
  await expect(page).toHaveURL(/\/dashboard\/stores\/new$/);
  await page.getByLabel(/Store name/).fill('Whitefield');
  // The only city is filled in already.
  await expect(page.getByRole('combobox', { name: /City/ })).toHaveText('Bengaluru');
  await page.getByLabel(/Building and street/).fill('No. 14, ITPL Main Road');
  await page.getByLabel(/Contact person/).fill('Asha Menon');
  await page.getByLabel(/^Phone/).fill('9800000007');
  await page.getByRole('button', { name: 'Create store' }).click();
  await expect(page.getByText('Place the pin on the map')).toBeVisible();
  // A found address moves the pin and fills area and pincode (KAN-268).
  await page.getByLabel('Search address or place').fill('ITPL Main Road');
  await page.getByLabel('Search address or place').press('Enter');
  await page.getByRole('button', { name: /ITPL Main Road, Whitefield/ }).click();
  await expect(page.getByLabel(/^Area/)).toHaveValue('Whitefield');
  await expect(page.getByLabel(/Pincode/)).toHaveValue('560066');
  await page.getByRole('button', { name: /^Map pin/ }).click();
  await expect(page.getByText('Place the pin on the map')).toHaveCount(0);
  await page.getByRole('button', { name: 'Create store' }).click();

  await expect(page).toHaveURL(/\/dashboard\/stores\/s7$/);
  await expect(page.getByText('Whitefield added as BLR-07')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Taking orders' })).toBeDisabled();
  const created = sent.created as { latitude: number; longitude: number };
  expect(created).toMatchObject({
    name: 'Whitefield',
    city_id: 'blr',
    contact_phone: '+919800000007'
  });
  // Clicked in the middle of a map that moved to the found address.
  expect(created.latitude).toBeCloseTo(12.9698, 3);
  expect(created.longitude).toBeCloseTo(77.75, 3);
});

test('a store manager closes and opens a store but can not add or edit one (STR-W2.3)', async ({
  page
}) => {
  const sent = await fakeStores(page);
  await login(page, STORE_MANAGER);
  await page.goto('/dashboard/stores');
  await expect(page.getByRole('link', { name: '+ Add store' })).toHaveCount(0);
  await page
    .getByRole('table', { name: 'Dark stores' })
    .getByRole('link', { name: 'Indiranagar' })
    .click();
  await expect(page.getByRole('heading', { name: 'Indiranagar' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0);

  const toggle = page.getByRole('switch', { name: 'Taking orders' });
  await toggle.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Close Indiranagar?');
  await dialog.getByRole('combobox', { name: /Reason/ }).click();
  await page.getByRole('option', { name: 'Bad weather' }).click();
  await dialog.getByRole('button', { name: 'Close store' }).click();
  await expect(page.getByText(/Closed since 22 Dec 2026/)).toBeVisible();
  await expect(toggle).not.toBeChecked();
  expect(sent.closed).toEqual({ reason: 'bad_weather', note: null });

  await toggle.click();
  await dialog.getByRole('button', { name: 'Open store' }).click();
  await expect(page.getByText('Indiranagar is open')).toBeVisible();
  await expect(toggle).toBeChecked();

  expect((await page.goto('/dashboard/stores/new'))?.status()).toBe(403);
  expect((await page.goto('/dashboard/stores/s1/edit'))?.status()).toBe(403);
});

test('the serviceability page is not taken for a store', async ({ page }) => {
  // An account no other spec uses: the limit is 5 sign-ins a minute per account.
  await login(page, OPS_EXECUTIVE);
  await page.goto('/dashboard/stores/serviceability');
  await expect(page.getByRole('heading', { name: 'Serviceability Checker' })).toBeVisible();
});
