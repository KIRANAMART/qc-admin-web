import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { importJob } from '../src/features/catalog-import/test-utils';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakeProducts } from './helpers/fake-products';
import { fakeRequests } from './helpers/fake-requests';

// KAN-376 (CAT-F3): approval queue, import wizard and export against a faked /admin/v1.
const CATALOG = '/dashboard/catalog';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path: string) {
  await fakeCatalog(page);
  await fakeProducts(page);
  const state = await fakeRequests(page);
  await page.goto(`${CATALOG}${path}`);
  return state;
}
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe('product requests, import and export', () => {
  // One sign-in for all tests; the limit is 5 a minute per account.
  test.describe.configure({ mode: 'serial' });
  let cookies: Awaited<ReturnType<BrowserContext['cookies']>>;
  const errors: string[] = [];
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto('/login?next=%2Fdashboard%2Foverview');
    await page.getByLabel('Email or mobile number').fill('catalog_manager@kiranamart.local');
    await page.getByLabel('Password').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard\/overview$/);
    cookies = await page.context().cookies();
    await page.close();
  });
  test.beforeEach(async ({ context, page }) => {
    await context.addCookies(cookies);
    errors.length = 0;
    page.on('pageerror', (error) => errors.push(error.message));
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test('queue: open a request, compare it and add the vendor to our product', async ({ page }) => {
    const state = await open(page, '/approvals');
    await page.getByRole('link', { name: 'Amul Toned Milk Pouch' }).click();
    await expect(page).toHaveURL(/\/approvals\/NP-000214$/);
    const table = page.getByRole('table', { name: 'Compare' });
    await expect(table.getByRole('row', { name: /Shelf life/ })).toContainText('Different');

    await page.getByRole('button', { name: 'Add to existing product' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox', { name: /200 ml/ }).click();
    await page.getByRole('option', { name: 'Add as a new size' }).click();
    await dialog.getByRole('button', { name: 'Add to this product' }).click();
    await expect(page.getByText(/^Added to Amul Toned Milk/)).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'r-milk/merge', body: { product_id: 'p-milk', sizes: [{}, { pack_size_id: null }] } }
    ]);
  });

  test('a new product: add its brand, pick the tax class, approve', async ({ page }) => {
    const state = await open(page, '/approvals/NP-000215');
    await expect(page.getByText('Nothing similar found.')).toBeVisible();
    await page.getByRole('link', { name: 'Approve as new' }).click();
    await expect(page.getByLabel('Name', { exact: false }).first()).toHaveValue(
      'Nilgiri Banana Chips'
    );
    await page.getByRole('button', { name: /Add .?Nilgiri Kitchen/ }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByLabel(/^Name/)).toHaveValue('Nilgiri Kitchen');
    await panel.getByRole('button', { name: /^(Add|Create)/ }).click();
    await expect(panel).toBeHidden();
    await page.getByLabel(/^Tax class/).click();
    await page.getByRole('option', { name: /Bread/ }).click();
    await page.getByRole('button', { name: 'Approve and create product' }).click();
    // The next one that waits, oldest first.
    await expect(page).toHaveURL(/\/approvals\/NP-000214$/);
    expect(state.sent).toMatchObject([
      {
        path: 'r-chips/approve',
        body: { brand_id: 'new-brand', pack_sizes: [{ request_size_id: 's-chips', size: 150 }] }
      }
    ]);
  });

  test('a known barcode is not a new product; reject it with a reason', async ({ page }) => {
    const state = await open(page, '/approvals/NP-000216');
    await expect(page.getByRole('button', { name: 'Approve as new' })).toBeDisabled();
    await page.getByRole('button', { name: 'Reject' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Reject request' }).click();
    await expect(dialog.getByText('Pick a reason').last()).toBeVisible();
    await dialog.getByRole('combobox', { name: /^Reason/ }).click();
    await page.getByRole('option', { name: 'Photos not usable' }).click();
    await dialog.getByRole('button', { name: 'Reject request' }).click();
    await expect(dialog).toBeHidden();
    expect(state.sent).toEqual([
      { path: 'r-butter/reject', body: { reason: 'photos_not_usable', message: null } }
    ]);
  });

  test('import: wrong file, good file, problems, confirm, done', async ({ page }) => {
    const state = await open(page, '/import');
    state.imports.current = importJob({ status: 'checking', checked_at: null });
    await page.getByRole('link', { name: 'Import a file' }).click();
    const input = page.getByLabel('Choose a CSV file');
    const file = (text: string) => ({
      name: 'winter-products.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(text)
    });
    await input.setInputFiles(file('sku,mrp\nA-1,20\n'));
    await expect(page.getByText(/missing: name, category, size, unit/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check file' })).toBeDisabled();
    await page.getByRole('button', { name: 'Remove' }).click();
    await input.setInputFiles(file('\uFEFFname;category;size;unit\r\nMilk;Milk;500;ml\r\n'));
    await expect(page.getByText(/^1 row, 1 KB$/)).toBeVisible();
    await page.getByRole('button', { name: 'Check file' }).click();
    await expect(page).toHaveURL(/\/import\/IM-000031$/);
    await expect(page.getByText('Checking 71 of 71 products')).toBeVisible();

    // The page asks again by itself.
    state.imports.current = importJob();
    const problems = page.getByRole('table', { name: 'Problems' });
    await expect(problems.getByText('This brand does not exist.')).toBeVisible({ timeout: 10_000 });
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download error file' }).click();
    expect((await download).suggestedFilename()).toBe('winter-products-errors.csv');

    await page.getByRole('button', { name: 'Import 65 products' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Import' }).click();
    await expect(page.getByText('65 products were imported, 4 left out.')).toBeVisible({
      timeout: 10_000
    });
    await page.getByRole('link', { name: 'Show imported products' }).click();
    await expect(page).toHaveURL(/\/products\?import=f-31$/);
    expect(state.sent.map(({ path }) => path)).toEqual(['upload', 'start']);
  });

  test('export: from the filtered products list', async ({ page }) => {
    const state = await open(page, '/products?status=active');
    await page.getByRole('link', { name: 'Import or export' }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByText('88 products, 171 rows')).toBeVisible();
    await panel.getByRole('radio', { name: 'Only prices and codes' }).click();
    await panel.getByRole('button', { name: 'Export' }).click();
    await expect(panel).toBeHidden();
    await expect(page.getByRole('table', { name: 'Files' }).getByText('Preparing')).toBeVisible();
    expect(state.sent).toMatchObject([
      { path: 'exports', body: { status: 'active', columns: 'prices' } }
    ]);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download template' }).click();
    expect((await download).suggestedFilename()).toBe('products-template.csv');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: PHONE });
    for (const [path, text] of [
      ['/approvals', 'Amul Toned Milk Pouch'],
      ['/approvals/NP-000214', 'Possible matches'],
      ['/approvals/NP-000215/approve', 'Approve and create product'],
      ['/import', 'winter-products.csv'],
      ['/import?panel=export', '88 products, 171 rows'],
      ['/import/new', 'Before you start'],
      ['/import/IM-000031', 'This brand does not exist.']
    ] as const) {
      test(`${path} fits`, async ({ page }) => {
        await open(page, path);
        await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
        expect(await pageWidth(page)).toBeLessThanOrEqual(PHONE.width);
      });
    }
  });
});
