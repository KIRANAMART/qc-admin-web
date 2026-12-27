// KAN-380 (CAT-I1): categories, brands, attributes and tax classes end to end on dev.
// The starter tree (php artisan catalog:seed-categories) is on the screen and in the customer API. Then the super
// admin makes one of everything in the real forms and meets the backend's answers: name taken, someone else was
// faster, still in use. Customers get every change of the tree at once.
// Data: everything is called "Test ... <letters>" and is deleted again, on the screens. While the test runs,
// customers can see the main category "Test Category <letters>".
import { expect, test, type Locator, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { devEnv } from './dev-env';
import {
  categories,
  deleteTestRecords,
  runLetters,
  shopCategories,
  type Category
} from './test-catalog';

const CATALOG = '/dashboard/catalog';
/** One main category per product group, and one branch down to its end. */
const STARTER_MAINS = [
  'fruits-and-vegetables',
  'milk-and-dairy',
  'atta-rice-and-dal',
  'frozen-food',
  'basic-medicines'
];

const run = runLetters();
const MAIN = `Test Category ${run}`;
const UPPER = `Test Shelf ${run} Upper`;
const LOWER = `Test Shelf ${run} Lower`;
const BRAND = `Test Brand ${run}`;
const ATTRIBUTE = `Test Attribute ${run}`;
const TAX = `Test Tax ${run}`;
/** Not a real HSN code: chapter 99 has no goods. */
const HSN = `9999${String(Math.floor(Math.random() * 10_000)).padStart(4, '0')}`;

const categoryRow = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('link', { name, exact: true }) });

const tableRow = (page: Page, table: string, name: string) =>
  page.getByRole('table', { name: table }).getByRole('row').filter({ hasText: name });

async function pick(page: Page, name: string, action: string) {
  await page.getByRole('button', { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: action, exact: true }).click();
}

async function drag(page: Page, from: Locator, to: Locator) {
  // The tree is long: first scroll, then measure both.
  await to.scrollIntoViewIfNeeded();
  await from.scrollIntoViewIfNeeded();
  const start = (await from.boundingBox())!;
  const end = (await to.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + 4, { steps: 8 });
  await page.mouse.up();
}

async function deleteOnScreen(page: Page, name: string, what: string) {
  await pick(page, name, 'Delete');
  await page
    .getByRole('dialog', { name: `Delete ${name}?` })
    .getByRole('button', { name: `Delete ${what}` })
    .click();
  await expect(page.getByText(`${name} deleted`)).toBeVisible();
}

const shopNames = async (main: string) =>
  (await shopCategories()).find(({ name }) => name === main)?.children.map(({ name }) => name);

test.describe.serial('catalog masters on dev (KAN-380)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  const id: Record<string, string> = {};
  let signedInAt = 0;

  test.beforeAll(async ({ browser }) => {
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    signedInAt = Date.now();
    await signIn(page, admin.identifier, admin.password);
    await deleteTestRecords(page); // of a run that broke
  });
  test.afterAll(async () => {
    await deleteTestRecords(page);
    await page.context().close();
  });

  test('the starter tree is on the screen and in the shop', async () => {
    const tree = await categories(page);
    const bySlug = new Map(tree.map((category) => [category.slug, category]));
    const hint = 'Is it seeded? Run: php artisan catalog:seed-categories';
    for (const slug of [...STARTER_MAINS, 'milk', 'toned-milk']) {
      expect(bySlug.has(slug), `${slug} is missing. ${hint}`).toBe(true);
    }

    await page.goto(`${CATALOG}/categories`);
    const mains = tree.filter(({ level }) => level === 1);
    await expect(
      page.getByText(`${mains.length} main categories, ${tree.length} in all`)
    ).toBeVisible();
    for (const { name } of mains) {
      await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }
    // Staff may rename them, so the names come from the backend.
    const names = ['milk-and-dairy', 'milk', 'toned-milk'].map((slug) => bySlug.get(slug)!.name);
    await page.getByLabel('Search categories').fill(names[2]!);
    for (const name of names) {
      await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }

    const inShop = (await shopCategories()).map(({ slug }) => slug);
    expect(inShop).toEqual(expect.arrayContaining(STARTER_MAINS));
  });

  test('a new branch: add, name taken, change the order', async () => {
    await page.goto(`${CATALOG}/categories`);
    await page.getByRole('link', { name: '+ Add category' }).click();
    await page.getByLabel('Name').fill(MAIN);
    await page.getByRole('combobox', { name: /Product group/ }).click();
    await page.getByRole('option', { name: 'Grocery', exact: true }).click();
    await page.getByRole('button', { name: 'Create category' }).click();
    await expect(page.getByText(`${MAIN} added`)).toBeVisible();
    expect(await shopNames(MAIN)).toEqual([]);

    for (const name of [UPPER, LOWER]) {
      await pick(page, MAIN, 'Add sub-category');
      await page.getByLabel('Name').fill(name);
      await page.getByRole('button', { name: 'Create category' }).click();
      await expect(page.getByText(`${name} added`)).toBeVisible();
    }
    for (const { id: key, name } of (await categories(page)) as Category[]) id[name] = key;

    // The same name again, in capitals: refused, with a link to the first one.
    await pick(page, MAIN, 'Add sub-category');
    await page.getByLabel('Name').fill(UPPER.toUpperCase());
    await page.getByRole('button', { name: 'Create category' }).click();
    await expect(
      page.getByText(`${MAIN} already has a sub-category called ${UPPER}.`)
    ).toBeVisible();
    await expect(page.getByRole('link', { name: `Open ${UPPER}` })).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await page.getByRole('button', { name: 'Cancel' }).click();

    expect(await shopNames(MAIN)).toEqual([UPPER, LOWER]);
    const move = (name: string) => page.getByRole('button', { name: `Move ${name}`, exact: true });
    await drag(page, move(LOWER), move(UPPER));
    await expect(page.getByText('Order saved')).toBeVisible();
    expect(await shopNames(MAIN)).toEqual([LOWER, UPPER]);

    // A colleague changes the branch while this page is open.
    const list = await call(page, 'GET', '/catalog/categories');
    const main = list.body.data.find((one: Category) => one.id === id[MAIN]);
    const colleague = await call(page, 'POST', '/catalog/categories/reorder', {
      parent_id: id[MAIN],
      category_ids: [id[UPPER], id[LOWER]],
      version: main.children_version
    });
    expect(colleague.status).toBe(200);
    await pick(page, UPPER, 'Move up');
    await expect(page.getByText('Someone else changed this branch a moment ago.')).toBeVisible();
    expect(await shopNames(MAIN)).toEqual([UPPER, LOWER]);
  });

  test('hiding a category, and a save after a colleague', async () => {
    await page.goto(`${CATALOG}/categories?q=${encodeURIComponent(run)}`);
    await pick(page, LOWER, 'Hide');
    await expect(page.getByText(`${LOWER} is hidden`)).toBeVisible();
    await expect(categoryRow(page, LOWER).last()).toContainText('Hidden');
    expect(await shopNames(MAIN)).toEqual([UPPER]);
    await pick(page, LOWER, 'Show');
    await expect(page.getByText(`${LOWER} is active again`)).toBeVisible();
    expect(await shopNames(MAIN)).toEqual([UPPER, LOWER]);

    await page.goto(`${CATALOG}/categories/${id[LOWER]}/edit`);
    await expect(page.getByLabel('Web address')).toBeDisabled();
    const second = await page.context().newPage();
    await second.goto(`${CATALOG}/categories/${id[LOWER]}/edit`);
    await second.getByLabel('Name').fill(`${LOWER} Two`);
    await second.getByRole('button', { name: 'Save changes' }).click();
    await expect(second.getByText('Changes saved')).toBeVisible();
    await second.close();

    await page.getByLabel('Name').fill(`${LOWER} One`);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText(/updated this category in the meantime/)).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(page.getByLabel('Name')).toHaveValue(`${LOWER} Two`);
    await page.getByLabel('Name').fill(LOWER);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();
    expect(await shopNames(MAIN)).toEqual([UPPER, LOWER]);
  });

  test('a brand with a discount limit', async () => {
    const add = async (name: string) => {
      await page.goto(`${CATALOG}/brands/new`);
      await page.getByLabel('Name').fill(name);
      await page.getByRole('radio', { name: 'Discount up to a limit' }).click();
      await page.getByLabel('Highest discount').fill('10');
      await page.getByRole('button', { name: 'Create brand' }).click();
    };
    await add(BRAND);
    await expect(page.getByText(`${BRAND} added`)).toBeVisible();
    // Spaces, dots and capitals make no new brand.
    await add(BRAND.toLowerCase().replaceAll(' ', '. '));
    await expect(page.getByText(`${BRAND} is already in the list.`).first()).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await page.getByRole('link', { name: `Open ${BRAND}` }).click();

    await expect(page).toHaveURL(/\/brands\/[0-9a-z]{26}\/edit$/);
    await expect(page.getByLabel('Highest discount')).toHaveValue('10');
    id[BRAND] = new URL(page.url()).pathname.split('/').at(-2)!;
    await page.getByRole('radio', { name: 'MRP only' }).click();
    await page.getByRole('checkbox', { name: 'Registered brand' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();
    await page.goto(`${CATALOG}/brands?q=${encodeURIComponent(BRAND)}`);
    await expect(tableRow(page, 'Brands', BRAND)).toContainText('Registered brand');
    await expect(tableRow(page, 'Brands', BRAND)).toContainText('MRP only');
  });

  test('an attribute for one main category', async () => {
    await page.goto(`${CATALOG}/attributes`);
    await expect(page.getByRole('button', { name: 'Shelf life', exact: true })).toBeVisible(); // built in
    await page.getByRole('button', { name: '+ Add attribute' }).click();
    const panel = page.getByRole('dialog');
    await panel.getByLabel('Name').fill(ATTRIBUTE);
    await panel.getByRole('checkbox', { name: MAIN }).click();
    await panel.getByRole('textbox', { name: 'Value 1' }).fill('Light');
    await panel.getByRole('textbox', { name: 'Value 2' }).fill('Dark');
    await panel.getByRole('button', { name: 'Create attribute' }).click();
    await expect(page.getByText(`${ATTRIBUTE} added`)).toBeVisible();

    await page.getByRole('button', { name: ATTRIBUTE, exact: true }).click();
    await expect(panel.getByRole('checkbox', { name: MAIN })).toBeChecked();
    await panel.getByRole('textbox', { name: 'Value 2' }).fill('Extra dark');
    await panel.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();
    await expect(tableRow(page, 'Attributes', ATTRIBUTE)).toContainText('Extra dark');
  });

  test('a tax class', async () => {
    const panel = page.getByRole('dialog');
    const fill = async (name: string) => {
      await page.goto(`${CATALOG}/tax?class=new`);
      await panel.getByLabel('Name').fill(name);
      await panel.getByLabel('HSN code').fill(HSN);
      await panel.getByRole('radio', { name: '5%', exact: true }).click();
      await panel.getByRole('button', { name: 'Create tax class' }).click();
    };
    await fill(TAX);
    await expect(page.getByText(`${TAX} added`)).toBeVisible();
    // The same code with the same rate exists once.
    await fill(`${TAX} Again`);
    await expect(panel.getByText(`Use the class ${TAX} instead.`)).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await panel.getByRole('link', { name: `Open ${TAX}` }).click();
    await expect(page).toHaveURL(/class=[0-9a-z]{26}$/);
    await expect(panel.getByRole('radio', { name: '5%', exact: true })).toBeChecked();
    id[TAX] = new URL(page.url()).searchParams.get('class')!;
  });

  test('what a product uses is counted and can not be deleted', async () => {
    // The backend allows 120 calls a minute per staff user, and the whole file needs more: here a new minute starts.
    test.setTimeout(150_000);
    await page.waitForTimeout(Math.max(0, signedInAt + 61_000 - Date.now()));

    const made = await call(page, 'POST', '/catalog/products', {
      name: `Test Product ${run}`,
      category_id: id[UPPER],
      brand_id: id[BRAND],
      tax_class_id: id[TAX],
      sold_as: 'packed',
      status: 'draft'
    });
    expect(made.status, JSON.stringify(made.body)).toBe(201);

    // A new rate asks first, because a product has this class.
    await page.goto(`${CATALOG}/tax?class=${id[TAX]}`);
    await page.getByRole('dialog').getByRole('radio', { name: '18%' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    const question = page.getByRole('dialog', { name: 'Change GST from 5% to 18%?' });
    await expect(question).toContainText('This changes 1 product for every new order');
    await question.getByRole('button', { name: 'Change to 18%' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();

    await page.goto(`${CATALOG}/tax?q=${HSN}`);
    await expect(tableRow(page, 'Tax classes', TAX)).toContainText('18%');
    await page.getByRole('button', { name: `Actions for ${TAX}` }).click();
    await expect(page.getByRole('menuitem', { name: /Delete/ })).toContainText('1 product uses it');

    await page.goto(`${CATALOG}/categories?q=${encodeURIComponent(run)}`);
    await expect(page.getByRole('link', { name: `${MAIN}: 1 product` })).toBeVisible();
    await pick(page, UPPER, 'Delete');
    const refused = page.getByRole('dialog', { name: `${UPPER} can't be deleted` });
    await expect(refused).toContainText('It has 1 product.');
    await refused.getByRole('button', { name: 'Close' }).first().click(); // the other one is the cross

    // The list of brands is open while the product is saved: only the backend knows it is in use.
    const product = made.body.data;
    expect((await call(page, 'DELETE', `/catalog/products/${product.id}`)).status).toBe(204);
    await page.goto(`${CATALOG}/brands?q=${encodeURIComponent(BRAND)}`);
    await expect(tableRow(page, 'Brands', BRAND)).toBeVisible();
    const again = await call(page, 'POST', '/catalog/products', {
      name: `Test Product ${run}`,
      category_id: id[UPPER],
      brand_id: id[BRAND],
      sold_as: 'packed',
      status: 'draft'
    });
    expect(again.status).toBe(201);
    await pick(page, BRAND, 'Delete');
    await page.getByRole('button', { name: 'Delete brand' }).click();
    await expect(page.getByRole('dialog', { name: `${BRAND} can't be deleted` })).toBeVisible();
    expect((await call(page, 'DELETE', `/catalog/products/${again.body.data.id}`)).status).toBe(
      204
    );
  });

  test('deletes everything again; the history keeps it', async () => {
    // Attributes hold on to their main category.
    await page.goto(`${CATALOG}/categories?q=${encodeURIComponent(run)}`);
    await deleteOnScreen(page, UPPER, 'category');
    await deleteOnScreen(page, LOWER, 'category');
    await pick(page, MAIN, 'Delete');
    await page.getByRole('button', { name: 'Delete category' }).click();
    const refused = page.getByRole('dialog', { name: `${MAIN} can't be deleted` });
    await expect(refused).toContainText(ATTRIBUTE);

    await page.goto(`${CATALOG}/attributes`);
    await deleteOnScreen(page, ATTRIBUTE, 'attribute');
    await page.goto(`${CATALOG}/categories?q=${encodeURIComponent(run)}`);
    await deleteOnScreen(page, MAIN, 'category');
    expect(await shopNames(MAIN)).toBeUndefined();
    await page.goto(`${CATALOG}/brands?q=${encodeURIComponent(BRAND)}`);
    await deleteOnScreen(page, BRAND, 'brand');
    await page.goto(`${CATALOG}/tax?q=${HSN}`);
    await deleteOnScreen(page, TAX, 'tax class');

    await page.goto(`/dashboard/access/audit?range=30d&record=${id[TAX]}`);
    const log = page.getByRole('table', { name: 'Audit log' });
    for (const action of ['Created', 'Updated', 'Deleted']) {
      await expect(log.getByRole('row').filter({ hasText: action })).toHaveCount(1);
    }
  });
});
