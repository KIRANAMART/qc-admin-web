import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { adminCookies } from './helpers/admin-session';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakeFees } from './helpers/fake-fees';

// KAN-446 (PRC-F2): fees, cash on delivery and commission against a faked /admin/v1.
const FEES = '/dashboard/pricing/fees';
const COMMISSION = '/dashboard/finance/commission';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path: string) {
  await fakeCatalog(page);
  const state = await fakeFees(page);
  await page.goto(path);
  return state;
}

test.describe('fees, cash on delivery and commission', () => {
  const errors: string[] = [];
  test.beforeEach(async ({ browser, context, page }) => {
    await context.addCookies(await adminCookies(browser));
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test('change the delivery fee: wrong steps are refused, good ones are saved', async ({
    page
  }) => {
    const state = await open(page, FEES);
    const free = page.getByRole('textbox', { name: /Free delivery from/ });
    await free.fill('90');
    await page.getByRole('button', { name: 'Save fees' }).click();
    await expect(page.getByText('Must be more than ₹99, the last step')).toBeVisible();
    expect(state.sent).toEqual([]);

    await free.fill('249');
    await expect(page.getByText('Add ₹99 more for free delivery')).toBeVisible();
    await page.getByRole('button', { name: 'Save fees' }).click();
    const question = page.getByRole('dialog', { name: 'Change the delivery fee?' });
    await expect(question.getByText(/have their own fees and stay/)).toBeVisible();
    await question.getByRole('button', { name: 'Save fees' }).click();
    await expect(question).toBeHidden();
    await expect(page.getByText('Delivery fee saved for all cities')).toBeVisible();
    await expect(free).toHaveValue('249');
    await expect(page.getByRole('button', { name: 'Save fees' })).toBeHidden();
    expect(state.sent).toMatchObject([
      { path: 'fees/delivery', body: { scope_type: 'all', free_from_paise: 24_900, version: 3 } }
    ]);
  });

  test('pick a store, give it own fees, and leave only after a question', async ({ page }) => {
    const state = await open(page, FEES);
    await page.getByRole('combobox', { name: /Fees for/ }).click();
    await page.getByPlaceholder('Search city or store').fill('indira');
    await page.getByRole('option', { name: /Indiranagar/ }).click();
    await expect(page).toHaveURL(/place=BLR-01/);
    await page.getByRole('button', { name: 'Set own fees' }).click();
    await page.getByRole('textbox', { name: 'Step 1, fee' }).fill('22');
    await page.getByRole('tab', { name: 'Cash on delivery' }).click();
    const leave = page.getByRole('dialog', { name: 'Leave without saving?' });
    await leave.getByRole('button', { name: 'Keep editing' }).click();
    await page.getByRole('button', { name: 'Save fees' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Save fees' }).click();
    await expect(page.getByText('Own fees', { exact: true })).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'fees/delivery', body: { scope_type: 'store', scope_id: 's1', version: 0 } }
    ]);
  });

  test('switch the handling fee off', async ({ page }) => {
    const state = await open(page, `${FEES}?tab=charges`);
    await page.getByRole('switch', { name: 'Handling fee' }).click();
    await page.getByRole('button', { name: 'Save fees' }).click();
    const question = page.getByRole('dialog');
    await expect(question.getByText(/pays ₹125.00 instead of ₹130.00/)).toBeVisible();
    await question.getByRole('button', { name: 'Save fees' }).click();
    await expect(page.getByText('Fees saved for all cities')).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'fees/charges', body: { handling_on: false, handling_fee_paise: 500 } }
    ]);
  });

  test('give a city its own cash limit', async ({ page }) => {
    const state = await open(page, `${FEES}?tab=cod`);
    const table = page.getByRole('table', { name: 'Cash on delivery in the cities' });
    await table.getByRole('button', { name: 'Change cash on delivery in Delhi' }).click();
    const panel = page.getByRole('dialog', { name: 'Cash on delivery, Delhi' });
    await panel.getByRole('textbox', { name: /Most to pay/ }).fill('5000');
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel).toBeHidden();
    await expect(table.getByText('₹5,000')).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'cod/del', body: { enabled: true, max_order_paise: 500_000, version: 0 } }
    ]);
  });

  test('add a vendor rate and change the default', async ({ page }) => {
    const state = await open(page, COMMISSION);
    await page.getByRole('button', { name: '+ Add vendor rate' }).click();
    const panel = page.getByRole('dialog', { name: 'Add vendor rate' });
    await panel.getByRole('combobox').click();
    await page.getByRole('option', { name: /Daily Needs Corner/ }).click();
    await panel.getByRole('textbox', { name: /Commission/ }).fill('9');
    await expect(panel.getByText('₹446.90')).toBeVisible();
    await panel.getByRole('button', { name: 'Save rate' }).click();
    await expect(panel).toBeHidden();
    const table = page.getByRole('table', { name: 'Vendors with their own rate' });
    await expect(table.getByText('Daily Needs Corner')).toBeVisible();

    await page.getByRole('button', { name: 'Change the default rate' }).click();
    const form = page.getByRole('dialog', { name: 'Change default rate' });
    await form.getByRole('textbox', { name: /Commission/ }).fill('10');
    await form.getByRole('button', { name: 'Save default rate' }).click();
    await expect(form).toBeHidden();
    await expect(page.getByText('10%', { exact: true })).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'commission/v42', body: { percent: 9, version: 0 } },
      { path: 'commission/default', body: { percent: 10, version: 2 } }
    ]);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: PHONE });
    for (const [path, text] of [
      [FEES, 'Example bill'],
      [`${FEES}?place=BLR-01`, 'Set own fees'],
      [`${FEES}?tab=charges`, 'Small cart fee'],
      [`${FEES}?history=true`, 'Lines can’t be changed or deleted.'],
      [`${FEES}?tab=cod`, 'Only online payment'],
      [`${FEES}?tab=cod&edit=del`, 'Customers can pay in cash'],
      [COMMISSION, 'Sri Lakshmi Stores'],
      [`${COMMISSION}?rate=v12`, 'Now 8%. The default is 12%'],
      [`${COMMISSION}?edit=default`, '28 vendors use the default.']
    ] as const) {
      test(`${path} fits`, async ({ page }) => {
        await open(page, path);
        await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(width).toBeLessThanOrEqual(PHONE.width);
      });
    }
  });
});

test('a role without the right gets 403 for the commission', async ({ page }) => {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill('marketing@kiranamart.local');
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
  expect((await page.goto(COMMISSION))?.status()).toBe(403);
});
