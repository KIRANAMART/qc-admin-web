// KAN-382 (CAT-I3): product files end to end on dev.
// A CSV file with good and bad rows goes browser -> admin web -> private bucket -> queue worker. The page says what is
// wrong before anything is saved, the good products are imported, and the error file is corrected and sent as it is.
// Then an export with one new price goes back in, which changes that product only.
// Data: "Test Product <letters> ..." of "Test Brand <letters>", all drafts, deleted at the end. The files themselves are
// deleted by the backend after 30 days. Settings: e2e-dev/README.md
import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { devEnv, waitForMail } from './dev-env';
import { deleteTestRecords, runLetters } from './test-catalog';

const IMPORT = '/dashboard/catalog/import';
const run = runLetters();
const BRAND = `Test Brand ${run}`;
const nameOf = (what: string) => `Test Product ${run} ${what}`;
const SHELF = 'Snacks and biscuits > Namkeen';
const COLUMNS = 'name,brand,category,sold_as,status,size,unit,mrp';
const row = (what: string, size: string, mrp: string, category = SHELF) =>
  [nameOf(what), BRAND, category, 'packed', 'draft', ...size.split(' '), mrp].join(',');

const FILE = [
  COLUMNS,
  row('Sev', '100 g', '40'),
  row('Sev', '200 g', '75'),
  row('Bhujia', '200 g', 'sixty'),
  row('Mixture', '1 kg', '220', 'Snacks > Nowhere'),
  row('Chivda', '250 g', '90.50')
].join('\n');

interface Listed {
  id: string;
  name: string;
  status: string;
}

test.describe.serial('product files on dev (KAN-382)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;

  const saved = async (): Promise<Listed[]> => {
    const search = encodeURIComponent(`Test Product ${run}`);
    const { status, body } = await call(page, 'GET', `/catalog/products?search=${search}`);
    expect(status).toBe(200);
    return body.data;
  };
  const names = async () => (await saved()).map(({ name }) => name).toSorted();
  /** "100 g": 4000 for each pack size. */
  const pricesOf = async (what: string) => {
    const { id } = (await saved()).find(({ name }) => name === nameOf(what))!;
    const { body } = await call(page, 'GET', `/catalog/products/${id}`);
    const sizes = body.data.pack_sizes as { label: string; mrp_paise: number }[];
    return Object.fromEntries(sizes.map(({ label, mrp_paise: mrp }) => [label, mrp]));
  };
  const tiles = () => page.locator('dl[aria-label="Products in this file"]');
  const upload = async (fileName: string, text: string, mode?: string) => {
    await page.goto(`${IMPORT}/new`);
    if (mode) await page.getByRole('radio', { name: mode }).click();
    await page
      .getByLabel('Choose a CSV file')
      .setInputFiles({ name: fileName, mimeType: 'text/csv', buffer: Buffer.from(text) });
    await page.getByRole('button', { name: 'Check file' }).click();
    await expect(page).toHaveURL(/\/import\/IM-\d+$/);
    // The worker checks it (Horizon queue "files"); the page asks every few seconds.
    await expect(tiles()).toBeVisible({ timeout: 60_000 });
  };
  const start = async () => {
    await page.getByRole('button', { name: /^Import \d+ products?$/ }).click();
    const question = page.getByRole('dialog');
    const facts = await question.getByRole('listitem').allTextContents();
    await question.getByRole('button', { name: 'Import', exact: true }).click();
    return facts;
  };
  const download = async (button: Locator) => {
    const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
    return readFile(await file.path(), 'utf8');
  };

  test.beforeAll(async ({ browser }) => {
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    await deleteTestRecords(page); // of a run that broke
    const brand = { name: BRAND, status: 'active', price_rule: 'up_to_mrp', registered: false };
    expect((await call(page, 'POST', '/catalog/brands', brand)).status).toBe(201);
  });
  test.afterAll(async () => {
    await deleteTestRecords(page);
    await page.context().close();
  });

  test('bad rows are shown before anything is saved, the good ones are imported', async () => {
    await upload(`test-import-${run}.csv`, FILE);
    await expect(tiles()).toHaveText('New2Changed0Left out2');
    const problems = page.getByRole('table', { name: 'Problems' });
    await expect(problems.getByRole('row').filter({ hasText: nameOf('Bhujia') })).toContainText(
      /4.*mrp.*sixty/
    );
    await expect(problems.getByRole('row').filter({ hasText: nameOf('Mixture') })).toContainText(
      /5.*category.*Snacks > Nowhere/
    );
    expect(await saved(), 'the check saves nothing').toEqual([]);

    expect(await start()).toEqual(['2 products will be added.', '2 products will be left out.']);
    await expect(page.getByText('2 products were imported, 2 left out.')).toBeVisible({
      timeout: 60_000
    });
    expect((await saved()).map(({ status }) => status)).toEqual(['draft', 'draft']);
    expect(await pricesOf('Sev')).toEqual({ '100 g': 4000, '200 g': 7500 });
    expect(await pricesOf('Chivda')).toEqual({ '250 g': 9050 });

    const number = new URL(page.url()).pathname.split('/').at(-1)!;
    const mail = await waitForMail(devEnv.staff().identifier, new RegExp(`${number} is done`));
    expect(mail, 'CATALOG_FILES_URL of the backend').toContain(
      `${new URL(page.url()).origin}${IMPORT}`
    );
  });

  test('the error file says why, and goes back in once it is corrected', async () => {
    const errorFile = await download(page.getByRole('button', { name: 'Download error file' }));
    const [header, ...lines] = errorFile
      .replace(/^\uFEFF/, '')
      .trim()
      .split(/\r?\n/);
    expect(header).toBe(`line,problem,${COLUMNS}`);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(new RegExp(`^4,.+${nameOf('Bhujia')}`));
    expect(lines[1]).toMatch(new RegExp(`^5,.+${nameOf('Mixture')}`));

    const corrected = errorFile.replace(',sixty', ',60').replaceAll('Snacks > Nowhere', SHELF);
    await upload(`test-import-${run}-corrected.csv`, corrected);
    await expect(page.getByText('No problems found.', { exact: false })).toBeVisible();
    expect(await start()).toEqual(['2 products will be added.']);
    await expect(page.getByText('All 2 products were imported.')).toBeVisible({ timeout: 60_000 });
    expect(await names()).toEqual(['Bhujia', 'Chivda', 'Mixture', 'Sev'].map(nameOf));
  });

  test('the first file again adds nothing twice', async () => {
    await upload(`test-import-${run}-again.csv`, FILE);
    await expect(page.getByText('Nothing can be imported.')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Import 0 products/ })).toBeDisabled();
    expect(await saved()).toHaveLength(4);
    await page.getByRole('button', { name: 'Cancel import' }).click();
  });

  test('an export with one new price changes only that product', async () => {
    await page.goto(IMPORT);
    // The newest file is on top; the list asks again until the worker is done.
    const newest = page.getByRole('table', { name: 'Files' }).getByRole('row').nth(1);
    await expect(newest).toContainText(/IM-\d+/);
    const [before] = /(IM|EX)-\d+/.exec(await newest.innerText())!;
    await page.goto(`${IMPORT}?panel=export`);
    const panel = page.getByRole('dialog', { name: 'Export products' });
    await panel.getByRole('combobox', { name: /Brand/ }).click();
    await page.getByPlaceholder('Search brands').fill(BRAND);
    await page.getByRole('option', { name: BRAND }).click();
    await expect(panel.getByText('4 products, 5 rows')).toBeVisible();
    await panel.getByRole('button', { name: 'Export', exact: true }).click();
    await expect(newest).not.toContainText(before);
    await expect(newest).toContainText('Ready', { timeout: 60_000 });
    const exported = await download(newest.getByRole('button', { name: /^Download/ }));
    const cheaper = exported.replace(/^(.*Sev.*,100,g,)40(\.00)?,/m, '$138,');
    expect(cheaper, exported).not.toBe(exported);

    await upload(`test-import-${run}-prices.csv`, cheaper, 'Add and change products');
    await expect(page.getByText('3 products are the same as in the catalog')).toBeVisible();
    const facts = await start();
    expect(facts[0]).toContain('1 product will change.');
    expect(facts[1]).toBe('1 pack size gets a lower MRP.');
    await expect(page.getByText('The product was imported.')).toBeVisible({ timeout: 60_000 });
    expect(await pricesOf('Sev')).toEqual({ '100 g': 3800, '200 g': 7500 });
    expect(await pricesOf('Chivda')).toEqual({ '250 g': 9050 });
  });
});
