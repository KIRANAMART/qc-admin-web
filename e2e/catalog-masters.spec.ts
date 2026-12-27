import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import { fakeCatalog } from './helpers/fake-catalog';

// KAN-374 (CAT-F1): category tree, brands, attributes and tax classes against a faked /admin/v1.
const CATALOG = '/dashboard/catalog';
// This role is used by few specs: the sign-in limit is 5 a minute per account.
const CATALOG_MANAGER = 'catalog_manager@kiranamart.local';

async function drag(page: Page, from: Locator, to: Locator) {
  const start = (await from.boundingBox())!;
  const end = (await to.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + 4, { steps: 8 });
  await page.mouse.up();
}

test.describe('catalog masters', () => {
  // One sign-in for all tests.
  test.describe.configure({ mode: 'serial' });
  let cookies: Awaited<ReturnType<BrowserContext['cookies']>>;
  const errors: string[] = [];
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await page.goto('/login?next=%2Fdashboard%2Foverview');
    await page.getByLabel('Email or mobile number').fill(CATALOG_MANAGER);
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

  test('categories: drags a new order, adds a sub-category', async ({ page }) => {
    const state = await fakeCatalog(page);
    await page.goto(`${CATALOG}/categories`);
    await page.getByRole('button', { name: 'Open Dairy, bread and eggs' }).click();
    await drag(
      page,
      page.getByRole('button', { name: 'Move Eggs' }),
      page.getByRole('button', { name: 'Move Milk' })
    );
    await expect(page.getByText('Order saved')).toBeVisible();
    expect(state.sent[0]).toMatchObject({
      path: 'categories/reorder',
      body: { parent_id: 'dairy', category_ids: ['eggs', 'milk', 'curd'] }
    });

    await page.getByRole('button', { name: 'Actions for Milk', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Add sub-category' }).click();
    await expect(page).toHaveURL(/\/categories\/new\?parent=milk$/);
    await page.getByLabel('Name').fill('Buttermilk');
    await expect(page.getByLabel('Web address')).toHaveValue('buttermilk');
    await page.getByRole('button', { name: 'Create category' }).click();
    await expect(page.getByText('Buttermilk added')).toBeVisible();
    // Its branch is open, so it can be seen.
    await expect(page.getByRole('link', { name: 'Buttermilk', exact: true })).toBeVisible();
  });

  test('categories on a phone: order with arrows', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const state = await fakeCatalog(page);
    await page.goto(`${CATALOG}/categories`);
    await expect(page.getByRole('button', { name: 'Move Cleaning' })).toBeHidden();
    await page.getByRole('button', { name: 'Change order' }).click();
    await page.getByRole('button', { name: 'Move Cleaning up' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('Order saved')).toBeVisible();
    expect(state.sent).toHaveLength(1);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(360);
  });

  test('brands: adds one with a discount limit', async ({ page }) => {
    const state = await fakeCatalog(page);
    await page.goto(`${CATALOG}/brands`);
    await page.getByRole('link', { name: '+ Add brand' }).click();
    await page.getByLabel('Name').fill('Happy Farms');
    await page.getByRole('radio', { name: 'Discount up to a limit' }).click();
    await page.getByLabel('Highest discount').fill('10');
    await page.getByRole('button', { name: 'Create brand' }).click();
    await expect(page).toHaveURL(/\/catalog\/brands$/);
    await expect(page.getByRole('table').getByText('Happy Farms')).toBeVisible();
    expect(state.sent[0]!.body).toMatchObject({
      price_rule: 'max_discount',
      max_discount_percent: 10
    });
  });

  test('attributes: panel in the URL, adds a choice', async ({ page }) => {
    await fakeCatalog(page);
    await page.goto(`${CATALOG}/attributes`);
    await page.getByRole('table').getByRole('button', { name: 'Storage', exact: true }).click();
    await expect(page).toHaveURL(/\?attribute=storage$/);
    await expect(page.getByRole('dialog').getByText('Built in.')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeHidden();

    await page.getByRole('button', { name: '+ Add attribute' }).click();
    const panel = page.getByRole('dialog');
    await panel.getByLabel('Name').fill('Roast');
    await panel.getByRole('checkbox', { name: 'Dairy, bread and eggs' }).click();
    await panel.getByRole('textbox', { name: 'Value 1' }).fill('Light');
    await panel.getByRole('textbox', { name: 'Value 2' }).fill('Dark');
    await panel.getByRole('button', { name: 'Create attribute' }).click();
    await expect(page.getByText('Roast added')).toBeVisible();
    await expect(
      page.getByRole('table').getByRole('button', { name: 'Roast', exact: true })
    ).toBeVisible();
  });

  test('tax classes: a new rate asks first', async ({ page }) => {
    const state = await fakeCatalog(page);
    await page.goto(`${CATALOG}/tax?class=biscuits`);
    await page.getByRole('radio', { name: '18%' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    const question = page.getByRole('dialog', { name: 'Change GST from 5% to 18%?' });
    await expect(question.getByText('Check with your CA before you save.')).toBeVisible();
    await question.getByRole('button', { name: 'Change to 18%' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();
    await expect(page.getByRole('row', { name: /Biscuits/ })).toContainText('18%');
    expect(state.sent).toHaveLength(1);
  });
});
