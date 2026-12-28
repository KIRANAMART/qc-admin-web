import { expect, test, type Page } from '@playwright/test';
import { priceFile } from '../src/features/pricing/test-utils';
import { adminCookies } from './helpers/admin-session';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakePricing } from './helpers/fake-pricing';

// KAN-445 (PRC-F1): store prices, rules, history and price files against a faked /admin/v1.
const PRICING = '/dashboard/pricing';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path = '') {
  await fakeCatalog(page);
  const state = await fakePricing(page);
  await page.goto(`${PRICING}${path}`);
  return state;
}
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe('prices, rules and price files', () => {
  const errors: string[] = [];
  test.beforeEach(async ({ browser, context, page }) => {
    await context.addCookies(await adminCookies(browser));
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test('set a price: above the MRP is refused, a good one is saved', async ({ page }) => {
    const state = await open(page, '?store=BLR-01');
    const table = page.getByRole('table', { name: 'Prices' });
    await expect(table.getByText('No price')).toBeVisible();
    await table
      .getByRole('button', { name: /Marie Gold/ })
      .first()
      .click();
    const panel = page.getByRole('dialog');
    const price = panel.getByRole('textbox', { name: /Selling price/ });
    await price.fill('36');
    await panel.getByRole('button', { name: 'Save price' }).click();
    await expect(panel.getByText(/More than the MRP of ₹35.00/)).toBeVisible();
    expect(state.sent).toEqual([]);

    await price.fill('32.50');
    await expect(panel.getByText('7% off MRP')).toBeVisible();
    await panel.getByRole('button', { name: 'Save price' }).click();
    await expect(panel).toBeHidden();
    await expect(table.getByText('₹32.50')).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'prices/p1', body: { store_id: 's1', price_paise: 3250, version: 4 } }
    ]);
  });

  test('add a rule: see what changes first', async ({ page }) => {
    const state = await open(page, '/rules?rule=new&category=milk');
    const form = page.getByRole('form', { name: 'Add price rule' });
    await form.getByRole('textbox', { name: /Markup/ }).fill('12.5');
    await form.getByRole('button', { name: 'See what changes' }).click();
    const question = page.getByRole('dialog', { name: '312 prices change' });
    await expect(question.getByText(/200 go down, 100 go up/)).toBeVisible();
    expect(state.sent).toEqual([]);
    await question.getByRole('button', { name: 'Save rule' }).click();
    await expect(question).toBeHidden();
    expect(state.sent).toMatchObject([
      { path: 'rules', body: { target_id: 'milk', method: 'markup', percent: 12.5 } }
    ]);
  });

  test('price file: wrong file, good file, problems, save', async ({ page }) => {
    const state = await open(page, '/import/new');
    state.file = priceFile({ status: 'checking', counts: null, checked_at: null });
    const input = page.getByLabel('Choose a CSV file');
    const file = (text: string) => ({
      name: 'prices-bengaluru.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(text)
    });
    await input.setInputFiles(file('sku,mrp\nA-1,20\n'));
    await expect(page.getByText(/store_code, selling_price are missing/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check file' })).toBeDisabled();
    await input.setInputFiles(file('store_code,sku,selling_price\nBLR-01,PR-000233-2,32.50\n'));
    await page.getByRole('button', { name: 'Check file' }).click();
    await expect(page).toHaveURL(/\/import\/PF-000018$/);

    // The page asks again by itself.
    state.file = priceFile();
    const problems = page.getByRole('table', { name: 'Problems' });
    await expect(problems.getByText('More than the MRP of ₹88.00')).toBeVisible({
      timeout: 10_000
    });
    await page.getByRole('button', { name: 'Save 431 prices' }).click();
    const question = page.getByRole('dialog');
    await question.getByRole('checkbox').click();
    await question.getByRole('button', { name: 'Save 431 prices' }).click();
    await expect(page.getByRole('link', { name: /price history/i }).last()).toBeVisible({
      timeout: 10_000
    });
    expect(state.sent.map(({ path }) => path)).toEqual(['upload', 'start']);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: PHONE });
    for (const [path, text] of [
      ['?store=BLR-01', 'Marie Gold'],
      ['?store=BLR-01&set=p1', 'Selling price'],
      ['/mrp-requests', 'Sri Lakshmi Stores'],
      ['/rules', 'Buying cost + 12.5%'],
      ['/rules?rule=new', 'See what changes'],
      ['/rules?tab=limits', 'All categories'],
      ['/history', 'Milk, Bengaluru'],
      ['/import', 'prices-bengaluru.csv'],
      ['/import/new', 'Check file'],
      ['/import/PF-000018', 'More than the MRP of ₹88.00']
    ] as const) {
      test(`${path || '/'} fits`, async ({ page }) => {
        await open(page, path);
        await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
        expect(await pageWidth(page)).toBeLessThanOrEqual(PHONE.width);
      });
    }
  });
});
