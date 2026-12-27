import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { fakeCatalog } from './helpers/fake-catalog';
import { fakeProducts } from './helpers/fake-products';

// KAN-375 (CAT-F2): products list, form, product page and media library against a faked /admin/v1.
const CATALOG = '/dashboard/catalog';
const PHONE = { width: 360, height: 740 };

async function open(page: Page, path: string) {
  await fakeCatalog(page);
  const state = await fakeProducts(page);
  await page.goto(`${CATALOG}${path}`);
  return state;
}
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe('products', () => {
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

  test('list: search, filter, open a product and hide it', async ({ page }) => {
    const state = await open(page, '/products');
    const table = page.getByRole('table', { name: 'Products' });
    await expect(table.getByText('Missing: MRP, tax class')).toBeVisible();
    await page.getByLabel('Status').selectOption('active');
    await expect(page).toHaveURL(/status=active/);
    await expect(table.getByRole('row')).toHaveCount(2);
    await table.getByRole('link', { name: 'Amul Toned Milk' }).click();
    await expect(page).toHaveURL(/\/products\/PR-000482$/);
    await expect(page.getByRole('cell', { name: '8901262010023' })).toBeVisible();

    await page.getByRole('button', { name: 'Open image 1' }).click();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('Image 2 of 2')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Actions for Amul Toned Milk' }).click();
    await page.getByRole('menuitem', { name: 'Hide', exact: true }).click();
    await page.getByRole('button', { name: 'Hide product' }).click();
    await expect(page.getByText("Customers don't see it.")).toBeVisible();
    expect(state.sent.map(({ path }) => path)).toEqual(['products/p-milk/hide']);
  });

  test('form: a new product with two pack sizes, a new image and a crop', async ({ page }) => {
    const state = await open(page, '/products/new');
    await page.getByRole('textbox', { name: 'Name', exact: false }).first().fill('Amul Lassi');
    await page.getByLabel('Category').click();
    await page.getByPlaceholder('Search categories').fill('toned');
    await page.getByRole('option', { name: /Toned milk/ }).click();
    const first = page.getByRole('listitem', { name: 'Pack size 1' });
    await first.getByRole('textbox', { name: 'Size' }).fill('200');
    await first.getByLabel('Unit').selectOption('ml');
    await first.getByLabel('MRP').fill('25');
    await page.getByRole('button', { name: 'Add pack size' }).click();
    const second = page.getByRole('listitem', { name: 'Pack size 2' });
    await second.getByRole('textbox', { name: 'Size' }).fill('0.2');
    await second.getByLabel('Unit').selectOption('l');
    await page.getByRole('button', { name: 'Create product' }).click();
    await expect(second.getByText('Same as 200 ml')).toBeVisible();
    await second.getByRole('textbox', { name: 'Size' }).fill('1');
    await expect(second.getByText('Same as 200 ml')).toBeHidden();

    // A real picture of 1600 x 900, drawn by the browser itself.
    const photo = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 900;
      return canvas.toDataURL('image/png').split(',')[1]!;
    });
    await page.getByLabel('Choose images').setInputFiles({
      name: 'new-photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64')
    });
    await expect(page.getByText('Crop new-photo.png')).toBeVisible();
    await page.getByTestId('crop-frame').press('ArrowLeft');
    await page.getByRole('button', { name: 'Use this crop' }).click();
    await expect(page.getByRole('button', { name: 'Image 1: new-photo.png' })).toBeVisible();

    await page.getByRole('button', { name: 'Create product' }).click();
    await expect(page).toHaveURL(/\/products\/PR-000900$/);
    await expect(page.getByText('Amul Lassi added')).toBeVisible();
    const [crop, created] = state.sent;
    expect(crop).toMatchObject({ body: { crop: { size: 900, y: 0 } } });
    expect(created!.body).toMatchObject({
      status: 'draft',
      pack_sizes: [
        { size: 200, unit: 'ml', mrp_paise: 2500 },
        { size: 1, unit: 'l', mrp_paise: null }
      ],
      images: [{ image_id: 'up-6' }]
    });
  });

  test('form on a phone: rows fold, order with a drag, asks before leaving', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, '/products/PR-000482/edit');
    const second = page.getByRole('listitem', { name: 'Pack size 2' });
    await expect(second.getByLabel('Barcode')).toBeHidden();
    await second.getByRole('button', { name: 'Edit pack size 2' }).click();
    await expect(second.getByLabel('Barcode')).toHaveValue('8901262010023');

    await page.getByRole('button', { name: 'Move image 2' }).press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'Image 1: amul-toned-1l.jpg' })).toBeVisible();
    expect(await pageWidth(page)).toBeLessThanOrEqual(PHONE.width);

    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('Leave without saving?')).toBeVisible();
    await page.getByRole('button', { name: 'Leave', exact: true }).click();
    await expect(page).toHaveURL(/\/products\/PR-000482$/);
    expect(await pageWidth(page)).toBeLessThanOrEqual(PHONE.width);
  });

  test('a panel over the form has its own fields', async ({ page }) => {
    await open(page, '/products/PR-000482/edit');
    await page.getByLabel('Brand', { exact: false }).first().click();
    await page.getByRole('button', { name: 'Add brand' }).click();
    const panel = page.getByRole('dialog', { name: 'Add brand' });
    // Both forms have a status: a click in the panel must not change the product.
    await panel.getByText('Also hides its products').click();
    await expect(panel.getByRole('radio', { name: 'Hidden' })).toBeChecked();
    await panel.getByText('Its products can be bought').click();
    await panel.getByLabel('Name').fill('Happy Farms');
    await panel.getByRole('button', { name: 'Create brand' }).click();
    await expect(panel).toBeHidden();
    await expect(page.getByRole('combobox', { name: /Brand/ })).toHaveText('Happy Farms');
    await expect(page.getByRole('radio', { name: 'Active' })).toBeChecked();
    await expect(page).toHaveURL(/\/edit$/);
  });

  test('media library: alt text, and crop over the open panel', async ({ page }) => {
    const state = await open(page, '/media');
    await page.getByRole('button', { name: /amul-toned-500/ }).click();
    await expect(page).toHaveURL(/image=front/);
    const panel = page.getByRole('dialog', { name: 'amul-toned-500.jpg' });
    await panel.getByRole('textbox', { name: 'Alt text' }).fill('Amul Toned Milk, 500 ml pouch');
    await panel.getByRole('button', { name: 'Save alt text' }).click();
    await expect(page.getByText('Alt text saved')).toBeVisible();
    await panel.getByRole('button', { name: 'Crop' }).click();
    await page.getByRole('button', { name: 'Rotate' }).click();
    await page.getByRole('button', { name: 'Use this crop' }).click();
    // The panel under the crop tool is still there.
    await expect(page.getByTestId('crop-frame')).toBeHidden();
    await expect(panel).toBeVisible();
    expect(state.sent.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'PATCH media/front',
      'POST media/front/crop'
    ]);
  });
});
