// KAN-449 (PRC-I1): prices end to end on dev.
// A price is set in the store price list and customers see it on the product page at once. A price rule sets the price of
// a pack size that has none, after "What changes" was shown. Then a CSV file with 500 rows goes browser -> admin web ->
// private bucket -> queue worker, with a report of what was left out. Settings and data: e2e-dev/README.md
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { devEnv, SHOP_URL, waitForMail } from './dev-env';
import {
  draftSkus,
  PRICE_BRAND,
  PRICE_PRODUCT,
  priceBrand,
  putOnSale,
  takeOffSale
} from './price-goods';
import { closeTestStores, openTestStores, type TestStore } from './test-area-stores';
import { deleteTestRecords, runLetters } from './test-catalog';

const PRICES = '/dashboard/pricing';
const FILES = `${PRICES}/import`;
const NO_STOCK =
  'The shop does not sell the test product at the test store: stock (KAN-84) is not there yet.';

test.describe.serial('prices on dev (KAN-449)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let signedInAt: number;
  let stores: { main: TestStore; neighbour: TestStore };
  let product: Awaited<ReturnType<typeof putOnSale>>;

  interface StorePrice {
    store: { id: string };
    price_paise: number | null;
    set_by: string | null;
    version: number;
  }
  const saved = async (packSizeId: string): Promise<StorePrice> => {
    const { body } = await call(page, 'GET', `/pricing/prices/${packSizeId}`);
    return (body.data.stores as StorePrice[]).find(({ store }) => store.id === stores.main.id)!;
  };
  /** Prepares data; the test itself uses the screens. */
  const setPrice = async (packSizeId: string, paise: number) => {
    const { version } = await saved(packSizeId);
    const { status, body } = await call(page, 'PUT', `/pricing/prices/${packSizeId}`, {
      store_id: stores.main.id,
      price_paise: paise,
      confirm_unusual: true,
      version
    });
    expect(status, JSON.stringify(body)).toBe(200);
  };
  const deleteRules = async () => {
    const brand = await priceBrand(page);
    const { body } = await call(page, 'GET', '/pricing/rules?per_page=100');
    const ours = (body.data as { id: string; target_id: string | null }[]).filter(
      ({ target_id: target }) => target === brand.id
    );
    for (const { id } of ours) await call(page, 'DELETE', `/pricing/rules/${id}`);
  };

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(180_000);
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    signedInAt = Date.now();
    stores = await openTestStores(page);
    product = await putOnSale(page);
    await deleteRules(); // of a run that broke
    await setPrice(product.small.id, 9000);
    await setPrice(product.big.id, 42000);
  });
  test.afterAll(async () => {
    test.setTimeout(180_000);
    await deleteRules();
    await deleteTestRecords(page);
    await takeOffSale(page);
    await closeTestStores(page, [stores.main, stores.neighbour]);
    await page.context().close();
  });

  test('a new price is refused above the MRP, saved, and written in the history', async () => {
    await page.goto(`${PRICES}?store=${stores.main.code}&q=${encodeURIComponent(PRICE_PRODUCT)}`);
    const row = page
      .getByRole('table', { name: 'Prices' })
      .getByRole('row')
      .filter({ hasText: '1 kg' });
    await expect(row).toContainText('₹90');
    await page.goto(`${PRICES}?store=${stores.main.code}&set=${product.small.id}`);
    const panel = page.getByRole('dialog', { name: 'Set price' });
    const price = panel.getByRole('textbox', { name: /Selling price/ });
    await expect(price).toHaveValue('90.00');
    await price.fill('101');
    await panel.getByRole('button', { name: 'Save price' }).click();
    await expect(price).toHaveAttribute('aria-invalid', 'true');
    expect((await saved(product.small.id)).price_paise, 'nothing is saved').toBe(9000);

    const note = `Test ${Date.now()}`;
    await price.fill('84.50');
    await panel.getByRole('textbox', { name: 'Note' }).fill(note);
    await panel.getByRole('button', { name: 'Save price' }).click();
    await expect(page.getByText(`${PRICE_PRODUCT}, 1 kg is ₹84.50`)).toBeVisible();
    await expect(panel).toHaveCount(0);
    expect(await saved(product.small.id)).toMatchObject({ price_paise: 8450, set_by: 'hand' });

    await page.goto(`${PRICES}/history?item=${product.small.id}&at=${stores.main.code}`);
    const history = page.getByRole('dialog');
    await expect(history.getByText(note)).toBeVisible();
    await expect(history).toContainText('₹84.50');
  });

  test('customers see a new price on the product page at once', async ({ browser }) => {
    const shop = await browser.newContext({ baseURL: SHOP_URL });
    const customer = await shop.newPage();
    try {
      const { latitude, longitude } = stores.main;
      const chosen = await customer.request.post('/api/location', {
        data: {
          point: { latitude, longitude },
          place: { area: 'Test Area', city: 'Lakshadweep', pincode: '682555' }
        },
        headers: { Origin: new URL(SHOP_URL).origin }
      });
      expect(chosen.ok(), await chosen.text()).toBe(true);
      const address = `/product/price-test-basmati-${product.number.toLowerCase()}`;
      await customer.goto(address);
      await expect(customer.getByRole('heading', { level: 1 })).toContainText(PRICE_PRODUCT);
      test.skip((await customer.getByText('Not sold at your address.').count()) > 0, NO_STOCK);

      await expect(customer.getByText('₹84.50 per kg, all taxes included')).toBeVisible();
      const card = customer
        .getByRole('article')
        .filter({ has: customer.getByRole('heading', { name: PRICE_PRODUCT }) });
      await customer.goto('/category/basmati-rice');
      await expect(card).toContainText('₹84.50');

      await page.goto(`${PRICES}?store=${stores.main.code}&set=${product.small.id}`);
      const panel = page.getByRole('dialog', { name: 'Set price' });
      await panel.getByRole('textbox', { name: /Selling price/ }).fill('79');
      await panel.getByRole('button', { name: 'Save price' }).click();
      await expect(panel).toHaveCount(0);
      await customer.reload();
      await expect(card, 'the list of the category').toContainText('₹79');
      await customer.goto(address);
      // The old price stays on the page as "lowest price of the last 30 days".
      await expect(customer.getByText('₹79 per kg, all taxes included')).toBeVisible();
    } finally {
      await shop.close();
    }
  });

  test('a price rule shows what changes first, and a price set by hand stays until it is given back', async () => {
    await page.goto(`${PRICES}/rules?rule=new`);
    const panel = page.getByRole('dialog');
    const question = page.getByRole('dialog').filter({ hasText: 'Save rule' });
    await panel.getByRole('radio', { name: 'A brand' }).click();
    await panel.getByRole('combobox', { name: /Brand/ }).click();
    await page.getByPlaceholder('Search brands').fill(PRICE_BRAND);
    await page.getByRole('option', { name: PRICE_BRAND }).click();
    await panel.getByRole('combobox', { name: /Where/ }).click();
    await page.getByPlaceholder('Search cities and stores').fill(stores.main.code);
    await page.getByRole('option', { name: stores.main.code }).click();
    await panel.getByRole('radio', { name: /Take off the MRP/ }).click();
    const percent = panel.getByRole('textbox', { name: /Off MRP/ });
    await percent.fill('10');
    await panel.getByRole('button', { name: 'See what changes' }).click();
    await expect(question).toContainText('10% off MRP');
    await expect(question).toContainText('2 prices set by hand stay as they are.');
    await question.getByRole('button', { name: 'Save rule' }).click();
    await expect(page.getByText(/^Price Test Brand, .* is saved$/)).toBeVisible();
    expect((await saved(product.big.id)).price_paise, 'set by hand').toBe(42000);

    await page.goto(`${PRICES}?store=${stores.main.code}&set=${product.big.id}`);
    const price = page.getByRole('dialog', { name: 'Set price' });
    await expect(price).toContainText('The rule gives ₹405');
    await price.getByRole('button', { name: 'Use the rule' }).click();
    await page
      .getByRole('dialog', { name: 'Go back to the rule?' })
      .getByRole('button', { name: 'Use the rule' })
      .click();
    await expect(price).toHaveCount(0);
    expect(await saved(product.big.id)).toMatchObject({ price_paise: 40500, set_by: 'rule' });

    const menu = page.getByRole('button', { name: /^Actions for Price Test Brand/ });
    await page.goto(`${PRICES}/rules`);
    await menu.click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await percent.fill('12');
    await panel.getByRole('button', { name: 'See what changes' }).click();
    await expect(question).toContainText('1 price changes');
    await question.getByRole('button', { name: 'Save rule' }).click();
    // The worker writes the prices.
    await expect
      .poll(async () => (await saved(product.big.id)).price_paise, {
        message:
          'The rule did not reach the price. Is the worker running (Horizon queue "default")?',
        timeout: 60_000,
        intervals: [2000]
      })
      .toBe(39600);

    await page.goto(`${PRICES}/rules`);
    await menu.click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete rule' }).click();
    await expect(page.getByText(/^Price Test Brand, .* was deleted$/)).toBeVisible();
    // Nothing goes off sale because a rule is gone.
    expect(await saved(product.big.id)).toMatchObject({ price_paise: 39600, set_by: 'hand' });
  });

  test('a file with 500 prices ends with a report, and the corrected error file goes back in', async () => {
    test.setTimeout(300_000);
    // The backend allows 120 calls a minute per staff user: here a new minute starts.
    await page.waitForTimeout(Math.max(0, signedInAt + 61_000 - Date.now()));
    const run = runLetters();
    const skus = await draftSkus(page, run, 500);
    const line = (sku: string, price: string) => `${stores.main.code},${sku},${price}`;
    const rows = skus.map((sku, i) => {
      if (i < 4) return line(sku, '101'); // above the MRP
      if (i < 7) return line(sku, 'sixty');
      if (i < 10) return line(`${sku}-UNKNOWN`, '80');
      return line(sku, String(60 + (i % 40)));
    });
    const tiles = page.locator('dl[aria-label="Prices in this file"]');
    const upload = async (fileName: string, text: string) => {
      await page.goto(`${FILES}/new`);
      await page
        .getByLabel('Choose a CSV file')
        .setInputFiles({ name: fileName, mimeType: 'text/csv', buffer: Buffer.from(text) });
      await page.getByRole('button', { name: 'Check file' }).click();
      await expect(page).toHaveURL(/\/import\/PF-\d+$/);
      // The worker checks it (Horizon queue "files"); the page asks every few seconds.
      await expect(tiles).toBeVisible({ timeout: 60_000 });
    };
    const save = async (count: number) => {
      await page.getByRole('button', { name: `Save ${count} prices` }).click();
      const question = page.getByRole('dialog');
      await expect(question).toContainText(`${count} get a first price.`);
      await question.getByRole('button', { name: `Save ${count} prices` }).click();
      await expect(tiles).toContainText(`Prices changed${count}`, { timeout: 60_000 });
    };
    const priceOf = async (sku: string) => {
      const { body } = await call(page, 'GET', `/catalog/products?search=${sku}`);
      const { body: one } = await call(page, 'GET', `/catalog/products/${body.data[0].id}`);
      const size = (one.data.pack_sizes as { id: string; sku: string }[]).find(
        (packSize) => packSize.sku === sku
      )!;
      return (await saved(size.id)).price_paise;
    };

    await upload(`test-prices-${run}.csv`, ['store_code,sku,selling_price', ...rows].join('\n'));
    await expect(tiles).toContainText('Prices change490');
    await expect(tiles).toContainText('Left out10');
    const problems = page.getByRole('table', { name: 'Problems' });
    await expect(problems.getByRole('row').nth(1)).toContainText(/2.*101.*MRP/);
    expect(await priceOf(skus[10]!), 'the check saves nothing').toBeNull();
    await save(490);
    const number = new URL(page.url()).pathname.split('/').at(-1)!;
    expect(await priceOf(skus[10]!)).toBe(7000);
    expect(await priceOf(skus[499]!)).toBe(7900);
    expect(await priceOf(skus[0]!), 'a row with a problem').toBeNull();

    const mail = await waitForMail(devEnv.staff().identifier, new RegExp(`${number} is done`));
    expect(mail).toContain('490 prices saved.');
    expect(mail, 'PRICING_FILES_URL of the backend').toContain(
      `${new URL(page.url()).origin}${FILES}`
    );

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download error file' }).click()
    ]);
    const errors = await readFile(await download.path(), 'utf8');
    expect(errors.trim().split(/\r?\n/)).toHaveLength(11);
    const corrected = errors
      .replaceAll('-UNKNOWN', '')
      .replaceAll(',sixty', ',60')
      .replaceAll(/,101(?=\r?\n)/g, ',99');
    await upload(`test-prices-${run}-corrected.csv`, corrected);
    await expect(tiles).toContainText('Left out0');
    await save(10);
    expect(await priceOf(skus[0]!)).toBe(9900);
  });
});
