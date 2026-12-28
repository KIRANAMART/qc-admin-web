import { expect, test, type Page } from '@playwright/test';
import { adminCookies } from './helpers/admin-session';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakeInventory } from './helpers/fake-inventory';

// KAN-504 (INV-F1): stock, adjustments, movements, counts and low stock against a faked /admin/v1.
const STOCK = '/dashboard/inventory';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path = '') {
  await fakeCatalog(page);
  const state = await fakeInventory(page);
  await page.goto(`${STOCK}${path}`);
  return state;
}
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe('stock of the dark stores', () => {
  const errors: string[] = [];
  test.beforeEach(async ({ browser, context, page }) => {
    await context.addCookies(await adminCookies(browser));
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test('adjust stock: too many is refused, then three damaged packs are taken out', async ({
    page
  }) => {
    const state = await open(page, '?store=BLR-01');
    const row = page.getByRole('table', { name: 'Stock' }).getByRole('row', { name: /Marie Gold/ });
    await expect(row.getByText('46', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: /Actions/ }).click();
    await page.getByRole('menuitem', { name: 'Adjust stock' }).click();

    const panel = page.getByRole('dialog', { name: 'Adjust stock' });
    await expect(panel.getByRole('button', { name: 'Choose a reason' })).toBeDisabled();
    await panel.getByRole('button', { name: 'Damaged' }).click();
    const pieces = panel.getByRole('textbox', { name: /Pieces to take out/ });
    await pieces.fill('50');
    await panel.getByRole('button', { name: 'Take out' }).click();
    await expect(panel.getByText(/Only 42 can be taken out/)).toBeVisible();
    expect(state.sent).toEqual([]);

    await pieces.fill('3');
    await expect(panel.getByRole('status', { name: 'What changes' })).toContainText('43');
    await panel.getByRole('button', { name: 'Take out 3' }).click();
    await expect(panel).toBeHidden();
    await expect(page.getByText('3 pieces taken out. 43 on hand')).toBeVisible();
    await expect(row.getByText('43', { exact: true })).toBeVisible();
    expect(state.sent).toMatchObject([
      {
        path: 'adjustments',
        body: { stock_item_id: 'i1', reason: 'damaged', quantity: 3, seen_on_hand: 46 }
      }
    ]);
  });

  test('count on a phone: scan, type, finish, then approve the differences', async ({ page }) => {
    await page.setViewportSize(PHONE);
    const state = await open(page, '/audits/SC-000015');
    await expect(page.getByText('2 of 4')).toBeVisible();
    const search = page.getByRole('searchbox');
    await search.fill('8901000000202');
    await search.press('Enter');
    await expect(page.getByRole('textbox', { name: /Counted, Salted Peanuts/ })).toBeFocused();
    await page.keyboard.type('24');
    await page.keyboard.press('Enter');
    await expect(search).toBeFocused();
    await expect(page.getByText('3 of 4')).toBeVisible();
    expect(state.sent).toMatchObject([{ path: 'counts/c1/lines/l3', body: { counted: 24 } }]);
    expect(await pageWidth(page)).toBeLessThanOrEqual(PHONE.width);

    await page.getByRole('button', { name: 'Finish counting' }).click();
    await page.getByRole('button', { name: 'Finish with 3' }).click();
    await expect(page).toHaveURL(/\/audits\?store=BLR-01/);

    await page.goto(`${STOCK}/audits/SC-000015`);
    await page.getByRole('button', { name: 'Approve 3' }).click();
    const question = page.getByRole('dialog', { name: 'Approve 3 differences?' });
    await question.getByRole('button', { name: 'Approve' }).click();
    await expect(page.getByText(/Approved by Ravi Kumar/)).toBeVisible();
  });

  test('a number typed without a connection is sent once it is back', async ({ page, context }) => {
    const state = await open(page, '/audits/SC-000015');
    const peanuts = page.getByRole('textbox', { name: /Counted, Salted Peanuts/ });
    await expect(peanuts).toBeVisible();
    await page.route('**/counts/c1/lines/l3', (route) => route.abort());
    await context.setOffline(true);
    await peanuts.fill('24');
    await peanuts.blur();
    await expect(page.getByText('1 not sent yet')).toBeVisible();
    await page.unroute('**/counts/c1/lines/l3');
    await context.setOffline(false);
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect(page.getByText('3 of 4')).toBeVisible();
    expect(state.sent.at(-1)!.body).toMatchObject({ counted: 24 });
    expect(state.sent.at(-1)!.body.counted_at).toBeTruthy();
  });

  test('every page fits a phone', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, '?store=BLR-01');
    for (const [path, text] of [
      ['?store=BLR-01', 'Basmati Rice'],
      ['?store=BLR-01&adjust=i1', 'Choose a reason'],
      ['/adjustments?store=BLR-01', 'AD-000214'],
      ['/adjustments?store=BLR-01&id=AD-000215', 'Approve'],
      ['/ledger?store=BLR-01', 'GRN-000081'],
      ['/alerts?store=BLR-01', 'Onion'],
      ['/audits?store=BLR-01', 'Dairy, bread and eggs'],
      ['/audits?store=BLR-01&start=1', 'Start counting']
    ] as const) {
      await page.goto(`${STOCK}${path}`);
      await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
      expect(await pageWidth(page), path).toBeLessThanOrEqual(PHONE.width);
    }
  });
});
