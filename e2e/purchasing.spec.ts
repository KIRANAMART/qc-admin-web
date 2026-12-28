import { expect, test, type Page } from '@playwright/test';
import { inDays } from '../src/features/inventory/buying-test-utils';
import { adminCookies } from './helpers/admin-session';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakeInventory } from './helpers/fake-inventory';
import { fakePurchasing } from './helpers/fake-purchasing';

// KAN-505 (INV-F2): suppliers, purchase orders, goods inward and batches against a faked /admin/v1.
const INVENTORY = '/dashboard/inventory';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path: string) {
  await fakeCatalog(page);
  await fakeInventory(page);
  const state = await fakePurchasing(page);
  await page.goto(`${INVENTORY}${path}`);
  return state;
}
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe('buying goods for the dark stores', () => {
  const errors: string[] = [];
  test.beforeEach(async ({ browser, context, page }) => {
    await context.addCookies(await adminCookies(browser));
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test('from the low stock page to an order, and from the order to goods in the stock', async ({
    page
  }) => {
    const state = await open(page, '/purchase-orders/new?store=BLR-01&items=p1,p2');
    // The order: supplier, pieces and prices.
    await page.getByRole('combobox', { name: /^Supplier/ }).click();
    await page.getByRole('option', { name: /Nandi Distributors/ }).click();
    const biscuits = page.getByRole('textbox', { name: /^Pieces, .*Marie Gold/ });
    await expect(biscuits).toHaveValue('34');
    await biscuits.fill('20');
    await page.getByRole('textbox', { name: /^Pieces, .*Basmati/ }).fill('10');
    await expect(page.getByText('₹5,607').first()).toBeVisible();
    await page.getByRole('button', { name: 'Send order' }).click();
    const question = page.getByRole('dialog');
    await expect(question.getByText('orders@nandi.example')).toBeVisible();
    await question.getByRole('button', { name: 'Send order' }).click();
    await expect(page).toHaveURL(/\/purchase-orders\/PO-000046$/);

    // The van is here.
    await page.getByRole('button', { name: 'Receive goods' }).click();
    await expect(page).toHaveURL(/\/inward\/GR-000037/);
    await page.getByRole('textbox', { name: /^Invoice number/ }).fill('ND/26-27/4418');
    await page.getByLabel(/^Invoice date/).fill(inDays(0));
    await page.getByRole('textbox', { name: /^Invoice total/ }).fill('5607');
    await page
      .getByRole('table', { name: 'Products of this delivery' })
      .getByRole('button', { name: /Marie Gold/ })
      .click();

    // 20 came, two of them are broken. More refused than came is stopped.
    const panel = page.getByRole('dialog');
    await panel.getByRole('button', { name: 'Refuse some pieces' }).click();
    const refused = panel.getByRole('textbox', { name: /refuse/i });
    await refused.fill('21');
    await panel.getByLabel(/^Best before/).fill(inDays(150));
    await panel.getByRole('button', { name: 'Save and next' }).click();
    await expect(panel.getByText('Only 20 came')).toBeVisible();
    await refused.fill('2');
    await panel.getByRole('combobox', { name: 'Why' }).selectOption('Damaged');
    await panel.getByRole('button', { name: 'Save and next' }).click();

    await expect(page.getByRole('form', { name: /^Count Daawat/ })).toBeVisible();
    await page.getByLabel(/^Best before/).fill(inDays(300));
    await page.getByRole('button', { name: 'Save and next' }).click();
    await page.getByRole('button', { name: 'Check and finish' }).click();

    // The last look: money and the two pieces that are still open.
    await expect(page).toHaveURL(/\/inward\/GR-000037\/finish/);
    await expect(page.getByText(/The invoice says ₹5,607/)).toBeVisible();
    await expect(page.getByText('2 pieces are still open')).toBeVisible();
    await page.getByRole('button', { name: 'Finish', exact: true }).click();
    await expect(page.getByText('28 pieces are in the stock')).toBeVisible();
    await expect(page).toHaveURL(/\/inward\/GR-000037$/);

    expect(state.sent.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'POST purchase-orders',
      'POST purchase-orders/po1/send',
      'POST goods-receipts',
      // Once with the date, once more with the total.
      'PUT goods-receipts/GR-000037/invoice',
      'PUT goods-receipts/GR-000037/invoice',
      'PUT goods-receipts/GR-000037/lines/gl1',
      'PUT goods-receipts/GR-000037/lines/gl2',
      'POST goods-receipts/GR-000037/finish'
    ]);
    expect(state.sent[5]!.body).toMatchObject({ came: 20, refused: 2, refuse_reason: 'damaged' });
    expect(state.sent[7]!.body).toEqual({ rest_comes_later: true });
  });

  test('count on a phone, with a scanner and without a connection', async ({ page }) => {
    await page.setViewportSize(PHONE);
    const state = await open(page, '/inward/GR-000037');
    const search = page.getByRole('searchbox');
    await search.fill('8901063010000');
    state.offline = true;
    await search.press('Enter');
    await page.getByLabel(/^Best before/).fill(inDays(150));
    await page.getByRole('button', { name: 'Save and next' }).click();
    await expect(page.getByRole('form', { name: /^Count Daawat/ })).toBeVisible();
    expect(await pageWidth(page)).toBeLessThanOrEqual(PHONE.width);
    await page.keyboard.press('Escape');
    await expect(page.getByText(/No connection/)).toBeVisible();

    // Also after a reload the number is still there, and it goes out by itself.
    state.offline = false;
    await page.reload();
    await expect(page.getByText('1 of 2')).toBeVisible();
    await expect(page.getByText(/No connection/)).toBeHidden();
    expect(state.lines[0]!.came).toBe(20);
  });

  test('add a supplier', async ({ page }) => {
    const state = await open(page, '/suppliers/new');
    await page.getByRole('button', { name: 'Add supplier' }).click();
    await expect(page.getByText('Some fields need a correction.')).toBeVisible();
    await page.getByRole('textbox', { name: /^Name(?! on)/ }).fill('Sri Balaji Foods');
    await page.getByRole('textbox', { name: /^GSTIN/ }).fill('29AAPFN7730R1Z6');
    await page.getByRole('textbox', { name: /^FSSAI licence number/ }).fill('11225334000418');
    await page.getByLabel(/^FSSAI valid until/).fill(inDays(300));
    await page.getByRole('textbox', { name: /^Contact person/ }).fill('Lakshmi');
    await page.getByRole('textbox', { name: /^Mobile/ }).fill('9845000199');
    await page.getByRole('button', { name: 'Add supplier' }).click();
    await expect(page).toHaveURL(/\/suppliers$/);
    await expect(page.getByRole('link', { name: 'Sri Balaji Foods' })).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'suppliers', body: { gstin: '29AAPFN7730R1Z6', payment_days: 0, lead_days: 1 } }
    ]);
  });

  test('every page fits on a phone', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, '/suppliers');
    const pages: [path: string, text: RegExp][] = [
      ['/suppliers', /Nandi Distributors/],
      ['/suppliers/new', /What it sells/],
      ['/suppliers/sup1', /Suresh Gowda/],
      ['/purchase-orders?store=BLR-01', /PO-000046/],
      ['/purchase-orders/PO-000046', /Marie Gold/],
      ['/purchase-orders/PO-000046/edit', /Marie Gold/],
      ['/inward?store=BLR-01&tab=done', /GR-000037/],
      ['/inward/GR-000037', /Marie Gold/],
      ['/inward/GR-000037/finish', /Into the stock/],
      ['/batches?store=BLR-01', /Marie Gold/],
      ['/batches?store=BLR-01&status=no_date', /Onion/],
      ['/batches?store=all', /Indiranagar/]
    ];
    for (const [path, text] of pages) {
      await page.goto(`${INVENTORY}${path}`);
      await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
      expect(await pageWidth(page), path).toBeLessThanOrEqual(PHONE.width);
    }
  });
});
