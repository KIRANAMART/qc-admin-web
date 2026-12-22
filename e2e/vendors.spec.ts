import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { page as applicationPage } from '../src/features/vendor-applications/test-utils';
import {
  fourPeople,
  suspendedRow,
  suspendedVendor,
  threeLocations,
  vendor,
  vendorPage,
  vendorRow
} from '../src/features/vendors/test-utils';
import type { Vendor } from '../src/features/vendors/types';

// KAN-319 (VND-F2): list, suspend, tabs, map and edit against a faked /admin/v1.
const API = '**/api/backend/admin/v1';
const LIST = '/dashboard/partners/vendors';
// One sign-in each: the limit is 5 a minute per account, and other specs use the city head too.
const CITY_HEAD = 'city_head@kiranamart.local';
const MARKETING = 'marketing@kiranamart.local';

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** One vendor that changes with every action; returns the writes and how often it was loaded. */
async function fakeVendors(page: Page) {
  const state = { now: vendor(), loads: 0, sent: [] as { path: string; body: unknown }[] };
  await page.route(`${API}/stores/cities?*`, (route) =>
    route.fulfill({ json: { data: [], meta: { total: 0 } } })
  );
  await page.route(`${API}/partners/applications?*`, (route) =>
    route.fulfill({ json: applicationPage([], 4) })
  );
  await page.route(`${API}/partners/vendors?*`, (route) =>
    route.fulfill({
      json: vendorPage([state.now.status === 'suspended' ? suspendedRow() : vendorRow()])
    })
  );
  await page.route(`${API}/partners/vendors/v1/locations`, (route) =>
    route.fulfill({ json: { data: threeLocations } })
  );
  await page.route(`${API}/partners/vendors/v1/staff`, (route) =>
    route.fulfill({ json: { data: fourPeople } })
  );
  await page.route(`${API}/partners/vendors/v1`, (route) => {
    if (route.request().method() === 'GET') {
      state.loads += 1;
    } else {
      const body = route.request().postDataJSON() as { shop_name: string };
      state.sent.push({ path: 'edit', body });
      const business: Vendor['business'] = { ...state.now.business, shop_name: body.shop_name };
      state.now = { ...state.now, business, version: state.now.version + 1 };
    }
    return route.fulfill({ json: { data: state.now } });
  });
  for (const action of ['suspend', 'reactivate']) {
    await page.route(`${API}/partners/vendors/v1/${action}`, (route) => {
      state.sent.push({ path: action, body: route.request().postDataJSON() });
      state.now = action === 'suspend' ? suspendedVendor() : vendor();
      return route.fulfill({ json: { data: state.now } });
    });
  }
  return state;
}

test.describe('city head', () => {
  // One sign-in for both tests.
  test.describe.configure({ mode: 'serial' });
  let cookies: Awaited<ReturnType<BrowserContext['cookies']>>;
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await login(page, CITY_HEAD);
    cookies = await page.context().cookies();
    await page.close();
  });
  test.beforeEach(({ context }) => context.addCookies(cookies));

  test('suspends and reactivates a vendor, looks at the tabs, and edits it', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const state = await fakeVendors(page);
    await page.goto(LIST);
    await expect(page.getByRole('link', { name: '4 applications to review' })).toBeVisible();
    const table = page.getByRole('table', { name: 'Vendors' });
    const dialog = page.getByRole('dialog');
    await table.getByRole('button', { name: 'Actions for Jayanagar Fresh' }).click();
    await page.getByRole('menuitem', { name: 'Suspend' }).click();
    await expect(dialog.getByRole('button', { name: 'Suspend vendor' })).toBeDisabled();
    await dialog.getByRole('combobox', { name: /Reason/ }).click();
    await page.getByRole('option', { name: 'Food safety' }).click();
    await dialog.getByRole('button', { name: 'Suspend vendor' }).click();
    await expect(table.getByText('Food safety, 22 Dec')).toBeVisible();

    await table.getByRole('link', { name: 'Jayanagar Fresh', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST}/v1$`));
    await expect(page.getByText(/^Suspended by Ravi Kumar, 22 Dec/)).toBeVisible();
    const { loads } = state;
    await page.getByRole('button', { name: 'Reactivate' }).click();
    await dialog.getByRole('button', { name: 'Reactivate vendor' }).click();
    await expect(page.getByRole('button', { name: 'Suspend' })).toBeVisible();

    const tabs = page.getByRole('navigation', { name: 'Vendor pages' });
    await tabs.getByRole('link', { name: 'Delivery areas' }).click();
    await expect(
      page.getByRole('img', { name: 'Delivery areas of Jayanagar Fresh' })
    ).toBeVisible();
    await tabs.getByRole('link', { name: 'Staff' }).click();
    await expect(page.getByRole('table', { name: 'Staff' }).getByText('Imran Khan')).toBeVisible();
    await tabs.getByRole('link', { name: 'Locations' }).click();
    await page.getByRole('button', { name: 'JP Nagar' }).click();
    await expect(page).toHaveURL(/\/locations\?location=l2$/);
    await expect(dialog.getByText('2.5 km', { exact: true })).toBeVisible();
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    // Every load of a vendor is written to the audit log: tabs must not add any.
    expect(state.loads).toBe(loads);

    await page.getByRole('link', { name: 'Edit' }).click();
    await page.getByLabel(/Shop name/).fill('Jayanagar Daily');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST}/v1$`));
    await expect(page.getByRole('heading', { name: 'Jayanagar Daily' })).toBeVisible();
    expect(state.sent).toEqual([
      { path: 'suspend', body: { reason: 'food_safety', note: null } },
      { path: 'reactivate', body: { note: null } },
      { path: 'edit', body: expect.objectContaining({ shop_name: 'Jayanagar Daily', version: 4 }) }
    ]);
    expect(errors).toEqual([]);
  });

  test('on a phone nothing is wider than the screen, and a card opens the vendor', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fakeVendors(page);
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
    await page.goto(LIST);
    const card = page.getByRole('listitem').filter({ hasText: 'VN-000012' });
    await expect(card).toBeVisible();
    expect(await overflow()).toBe(0);
    await card.getByRole('button', { name: 'Actions for Jayanagar Fresh' }).click();
    await expect(page.getByRole('menuitem', { name: 'Suspend' })).toBeVisible();
    await page.keyboard.press('Escape');
    // Anywhere on the card, not only on the name.
    await card.click({ position: { x: 20, y: 70 } });
    await expect(page.getByText('Shetty Fresh Foods LLP').first()).toBeVisible();
    expect(await overflow()).toBe(0);
    for (const tab of ['locations?location=l1', 'areas', 'staff']) {
      await page.goto(`${LIST}/v1/${tab}`);
      await expect(
        page
          .getByText(/Jayanagar 4th Block|Imran Khan/)
          .filter({ visible: true })
          .first()
      ).toBeVisible();
      expect(await overflow()).toBe(0);
    }
  });
});

test('a role without the vendors permission gets the no access page', async ({ page }) => {
  await login(page, MARKETING);
  for (const path of ['', '/v1', '/v1/locations', '/v1/edit']) {
    const response = await page.goto(`${LIST}${path}`);
    expect(response?.status()).toBe(403);
  }
});
