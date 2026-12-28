import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { NOW } from '../src/features/pricing/coupons/test-utils';
import { adminCookies } from './helpers/admin-session';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakeCoupons } from './helpers/fake-coupons';

// KAN-447 (PRC-F3): coupons against a faked /admin/v1. The customer website uses the same FRESH20
// in its own smoke test (qc-customer-web, e2e/coupons.spec.ts).
const COUPONS = '/dashboard/pricing/coupons';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path = COUPONS) {
  await page.clock.setFixedTime(NOW);
  await fakeCatalog(page);
  const state = await fakeCoupons(page);
  await page.goto(path);
  return state;
}

test.describe('coupons', () => {
  const errors: string[] = [];
  test.beforeEach(async ({ browser, context, page }) => {
    await context.addCookies(await adminCookies(browser));
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test('create FRESH20 for Bengaluru: wrong values are refused, then it goes live', async ({
    page
  }) => {
    const state = await open(page);
    await page.getByRole('link', { name: '+ Add coupon' }).click();
    await page.getByRole('radio', { name: 'Percentage' }).click();
    await page.getByRole('textbox', { name: /^Code/ }).fill('fresh20');
    await page.getByRole('textbox', { name: /^Percent off/ }).fill('95');
    await page.getByRole('button', { name: 'Add coupon' }).click();
    await expect(page.getByText('Enter 1 to 90')).toBeVisible();
    expect(state.sent).toEqual([]);

    await page.getByRole('textbox', { name: /^Percent off/ }).fill('20');
    await page.getByRole('textbox', { name: /^At most/ }).fill('100');
    await page.getByRole('textbox', { name: /^From an item total/ }).fill('199');
    await page.getByLabel(/^Starts( \*)?$/).fill('2026-12-28');
    await page.getByLabel(/^Ends( \*)?$/).fill('2027-01-05');
    await page.getByRole('textbox', { name: /^Orders in total/ }).fill('1000');
    await page.getByRole('radio', { name: 'Chosen cities' }).click();
    await page.getByRole('combobox', { name: /Add a city/ }).click();
    await page.getByRole('option', { name: /Bengaluru/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByText('At most ₹1,00,000')).toBeVisible();
    await page.getByRole('button', { name: 'Add coupon' }).click();
    const question = page.getByRole('dialog', { name: 'Add FRESH20 and go live now?' });
    await question.getByRole('button', { name: 'Add and go live' }).click();
    await expect(page.getByText('FRESH20 is added and live now')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${COUPONS}$`));
    const row = page.getByRole('table', { name: 'Coupons' }).getByRole('row', { name: /FRESH20/ });
    await expect(row.getByText('20% off, up to ₹100 from ₹199')).toBeVisible();
    await expect(row.getByText('Bengaluru')).toBeVisible();
    expect(state.sent).toMatchObject([
      {
        method: 'POST',
        body: {
          code: 'FRESH20',
          percent: 20,
          max_discount_paise: 10_000,
          min_order_paise: 19_900,
          total_limit: 1_000,
          per_customer_limit: 1,
          scope_type: 'city',
          place_ids: ['blr'],
          is_listed: true
        }
      }
    ]);
  });

  test('change the limit of a used coupon; its offer stays locked', async ({ page }) => {
    const state = await open(page);
    await page.getByRole('link', { name: 'SAVE50' }).click();
    await expect(page.getByRole('textbox', { name: /^Code/ })).toBeDisabled();
    await page.getByRole('textbox', { name: /^Orders in total/ }).fill('8000');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('SAVE50 is saved')).toBeVisible();
    expect(state.sent).toMatchObject([
      { method: 'PATCH', path: 'c-save50', body: { total_limit: 8_000, version: 4 } }
    ]);
  });

  test('switch a coupon off and on again, and delete one nobody used', async ({ page }) => {
    const state = await open(page);
    const table = page.getByRole('table', { name: 'Coupons' });
    await table.getByRole('button', { name: 'Actions for SAVE50' }).click();
    await page.getByRole('menuitem', { name: 'Switch off' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Switch off' }).click();
    await expect(page.getByText('SAVE50 is switched off')).toBeVisible();
    await expect(table.getByText('SAVE50')).toBeHidden();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(table.getByText('SAVE50')).toBeVisible();

    await page.getByRole('tab', { name: /Starts later/ }).click();
    await table.getByRole('button', { name: 'Actions for NEWYEAR100' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete coupon' }).click();
    await expect(table.getByText('NEWYEAR100')).toBeHidden();
    expect(state.sent.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'POST c-save50/switch-off',
      'POST c-save50/switch-on',
      'DELETE c-newyear100'
    ]);
  });

  test('open the usage report of all coupons, then the orders of one', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: 'Usage report' }).click();
    const table = page.getByRole('table', { name: 'Usage of each coupon' });
    await expect(table.getByText('₹64,200')).toBeVisible();
    await table.getByRole('button', { name: 'SAVE50' }).click();
    await expect(page.getByRole('heading', { name: 'Uses of SAVE50' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'KM-2612-004812' }).first()).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Coupon usage' })).toBeVisible();
  });

  test.describe('on a phone', () => {
    test.use({ viewport: PHONE });
    for (const [path, text] of [
      ['', 'By code only'],
      ['?status=all', 'Switched off'],
      ['?history=c-save50', 'Orders in total 1,000 → 5,000'],
      ['/new', 'What customers see'],
      ['/new?copy=c-save50', 'Give the copy its own code and dates.'],
      ['/c-rain20/edit', 'RAIN20'],
      ['/c-save50/edit', '1,284 orders used this coupon.'],
      ['/report', '₹88,510'],
      ['/report?range=custom', 'Pick a first and a last day.'],
      ['/report?coupon=c-save50', 'KM-2612-004812'],
      ['/report?coupon=c-newyear100', 'Nobody has used it yet']
    ] as const) {
      test(`coupons${path} fits`, async ({ page }) => {
        await open(page, `${COUPONS}${path}`);
        await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(width).toBeLessThanOrEqual(PHONE.width);
      });
    }
  });
});

test('a role without the right gets 403 for the coupons', async ({ page }) => {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill('finance@kiranamart.local');
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
  expect((await page.goto(COUPONS))?.status()).toBe(403);
});
