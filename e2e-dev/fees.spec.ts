// KAN-450 (PRC-I2): fees, cash on delivery and commission end to end on dev.
// A fee is changed on the screen; the bill of customers there must have it within a minute, with nothing restarted, and
// the audit log must name the staff user. Only places and vendors of the tests are changed, never a default that real
// customers or vendors have. Settings and data: e2e-dev/README.md
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { billAt, keptBill, type CustomerBill } from './customer-bill';
import { devEnv } from './dev-env';
import { putOnSale, takeOffSale } from './price-goods';
import { closeTestStores, openTestStores, type TestStore } from './test-area-stores';
import { activeTestVendor, type TestVendor } from './test-vendor';

const FEES = '/dashboard/pricing/fees';
const COMMISSION = '/dashboard/finance/commission';
const AUDIT = '/dashboard/access/audit';
const NO_STOCK = 'The test store has nothing to sell: stock (KAN-84) is not there yet.';
/** The promise of the ticket: a change is in the bill within a minute. */
const IN_A_MINUTE = { timeout: 60_000, intervals: [500, 2_000] };

interface PlaceFees {
  scope_type: string;
  scope_id: string | null;
  delivery: { own: boolean; version: number };
  charges: { own: boolean; version: number };
}
interface CodSetting {
  city_id: string | null;
  city_code: string | null;
  own: boolean;
  enabled: boolean;
  max_order_paise: number;
  version: number;
}
interface VendorRate {
  own: boolean;
  percent: number;
  version: number;
}

test.describe.serial('fees, cash on delivery and commission on dev (KAN-450)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let customer: APIRequestContext;
  let me: { id: string; name: string };
  let stores: { main: TestStore; neighbour: TestStore };
  let cityId: string;
  let vendor: TestVendor;
  /** Finds the lines of this run in the history and the audit log. */
  const run = `Fee test ${Date.now()}`;

  async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
    const answer = await call(page, method, path, body);
    expect(answer.status, `${method} ${path}: ${JSON.stringify(answer.body)}`).toBeLessThan(300);
    return answer.body?.data as T;
  }
  const feesOf = async (id: string) =>
    (await api<PlaceFees[]>('GET', '/pricing/fees/places')).find((one) => one.scope_id === id)!;
  const codOfCity = async () =>
    (await api<CodSetting[]>('GET', '/pricing/cod')).find((one) => one.city_id === cityId)!;
  const rateOf = (id: string) => api<VendorRate>('GET', `/pricing/commission/vendor-rates/${id}`);

  /** Back to how it was before, also after a run that broke. */
  async function removeOwnSettings() {
    for (const [type, id] of [
      ['store', stores.main.id],
      ['city', cityId]
    ] as const) {
      const fees = await feesOf(id);
      for (const kind of ['delivery', 'charges'] as const) {
        if (!fees[kind].own) continue;
        await api('POST', '/pricing/fees/remove-own', {
          kind,
          scope_type: type,
          scope_id: id,
          version: fees[kind].version
        });
      }
    }
    const { own, version } = await codOfCity();
    if (own) await api('POST', `/pricing/cod/cities/${cityId}/remove`, { version });
  }
  async function removeOwnRate() {
    const { own, version } = await rateOf(vendor.id);
    if (own) await api('POST', `/pricing/commission/vendor-rates/${vendor.id}/remove`, { version });
  }

  const deliveryFeeAt = async (store: TestStore) =>
    (await billAt(customer, store)).fees.delivery_steps[0]!.fee_paise;
  const saveWithNote = async (note: string) => {
    await page.getByRole('button', { name: 'Save fees' }).click();
    const question = page.getByRole('dialog');
    await question.getByRole('textbox', { name: 'Note' }).fill(note);
    await question.getByRole('button', { name: 'Save fees' }).click();
    await expect(question).toHaveCount(0);
  };

  test.beforeAll(async ({ browser, playwright }) => {
    test.setTimeout(180_000);
    page = await (await browser.newContext()).newPage();
    customer = await playwright.request.newContext();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    me = await api('GET', '/auth/me');
    stores = await openTestStores(page);
    cityId = (await api<{ city: { id: string } }>('GET', `/stores/${stores.main.id}`)).city.id;
    vendor = await activeTestVendor(page, customer);
    await removeOwnSettings();
    await removeOwnRate();
  });
  test.afterAll(async () => {
    test.setTimeout(120_000);
    if (vendor) await removeOwnRate();
    if (stores && cityId) await removeOwnSettings();
    if (stores) await closeTestStores(page, [stores.main, stores.neighbour]);
    await customer?.dispose();
    await page?.context().close();
  });

  test('a new delivery fee of a store is in the bill of its customers within a minute', async () => {
    // Asked before the change, so the old fees are in the cache of the backend.
    const before = await deliveryFeeAt(stores.main);
    expect(before).toBe(await deliveryFeeAt(stores.neighbour));

    await page.goto(`${FEES}?place=${stores.main.code}`);
    await page.getByRole('button', { name: 'Set own fees' }).click();
    const fee = page.getByRole('textbox', { name: 'Step 1, fee' });
    await fee.fill('31');
    await saveWithNote(`${run} first`);
    await expect(page.getByText('Own fees', { exact: true })).toBeVisible();
    await expect.poll(() => deliveryFeeAt(stores.main), IN_A_MINUTE).toBe(3100);

    // Once more: now a cached fee of the store itself is replaced.
    await fee.fill('37');
    await saveWithNote(`${run} second`);
    await expect.poll(() => deliveryFeeAt(stores.main), IN_A_MINUTE).toBe(3700);
    expect(await deliveryFeeAt(stores.neighbour), 'the other store of the city').toBe(before);
  });

  test('the change is in the audit log with the staff user, and in the history', async () => {
    await page.goto(`${AUDIT}?actor=${me.id}&action=delivery_fee.*`);
    const rows = page.getByRole('table', { name: 'Audit log' }).getByRole('row');
    const changed = rows.filter({ hasText: 'Updated' }).first();
    await expect(changed).toContainText(me.name);
    await expect(changed).toContainText('Fees of a place');
    await changed.getByRole('button').click();
    const entry = page.getByRole('dialog');
    await expect(entry).toContainText('delivery_fee.updated');
    await expect(entry).toContainText(me.name);
    await expect(entry).toContainText(stores.main.id);
    await expect(entry).toContainText(`${run} second`);
    const steps = entry.getByRole('row').filter({ hasText: 'Steps' });
    await expect(steps.getByRole('cell').first()).toContainText('₹31 from ₹0');
    await expect(steps.getByRole('cell').last()).toContainText('₹37 from ₹0');

    await page.goto(`${FEES}?place=${stores.main.code}&history=true`);
    const line = page.getByRole('listitem').filter({ hasText: `${run} second` });
    await expect(line).toContainText(stores.main.name);
    await expect(line).toContainText(`by ${me.name}`);
  });

  test('small cart and handling fees of a city count in its stores', async () => {
    await page.goto(`${FEES}?place=ZZW&tab=charges`);
    await page.getByRole('button', { name: 'Set own fees' }).click();
    await page.getByRole('textbox', { name: /Handling fee/ }).fill('9');
    await page.getByRole('textbox', { name: /Small cart fee/ }).fill('23');
    await saveWithNote(`${run} city`);
    const charges = async (store: TestStore) => {
      const { fees } = await billAt(customer, store);
      return [fees.handling_paise, fees.small_cart?.fee_paise];
    };
    await expect.poll(() => charges(stores.main), IN_A_MINUTE).toEqual([900, 2300]);
    expect(await charges(stores.neighbour)).toEqual([900, 2300]);
    expect(await deliveryFeeAt(stores.main), 'the other set of fees stays').toBe(3700);
  });

  test('fees that a colleague saved first are not overwritten', async () => {
    await page.goto(`${FEES}?place=${stores.main.code}`);
    const fee = page.getByRole('textbox', { name: 'Step 1, fee' });
    await expect(fee).toHaveValue('37');
    const { version } = (await feesOf(stores.main.id)).delivery;
    await api('PUT', '/pricing/fees/delivery', {
      scope_type: 'store',
      scope_id: stores.main.id,
      slabs: [{ from_paise: 0, fee_paise: 4100 }],
      free_from_paise: 24900,
      version
    });
    await fee.fill('35');
    await saveWithNote(`${run} late`);
    await expect(page.getByText(/changed these fees a moment ago/)).toBeVisible();
    expect(await deliveryFeeAt(stores.main)).toBe(4100);
    await page.getByRole('button', { name: 'Load the new values' }).click();
    await expect(page.getByText(/^Saved now: .*₹41/)).toBeVisible();
    await saveWithNote(`${run} after loading`);
    await expect.poll(() => deliveryFeeAt(stores.main), IN_A_MINUTE).toBe(3500);
  });

  test('the bill of a cart has the new fees, and one kept for the checkout has the old ones', async () => {
    test.setTimeout(150_000);
    const { small } = await putOnSale(page);
    try {
      const path = `/pricing/prices/${small.id}`;
      const { stores: prices } = await api<{
        stores: { store: { id: string }; price_paise: number | null; version: number }[];
      }>('GET', path);
      const price = prices.find(({ store }) => store.id === stores.main.id)!;
      if (price.price_paise !== 9000) {
        await api('PUT', path, {
          store_id: stores.main.id,
          price_paise: 9000,
          confirm_unusual: true,
          version: price.version
        });
      }
      const items = [{ pack_size_id: small.id, quantity: 1, seen_price_paise: 9000 }];
      const first = await billAt(customer, stores.main, { items, keep_prices: true });
      test.skip(first.lines[0]?.status === 'not_sold_here', NO_STOCK);
      const amounts = ({ bill }: Pick<CustomerBill, 'bill'>) => [
        bill.item_total_paise,
        bill.delivery_fee_paise,
        bill.small_cart_fee_paise,
        bill.handling_fee_paise,
        bill.to_pay_paise
      ];
      expect(amounts(first)).toEqual([9000, 3500, 2300, 900, 15700]);

      await page.goto(`${FEES}?place=${stores.main.code}`);
      await page.getByRole('textbox', { name: 'Step 1, fee' }).fill('39');
      await saveWithNote(`${run} cart`);
      const now = () => billAt(customer, stores.main, { items, seen_fees: first.fees });
      await expect
        .poll(async () => amounts(await now()), IN_A_MINUTE)
        .toEqual([9000, 3900, 2300, 900, 16100]);
      const { changes } = await now();
      expect(changes?.needs_yes, 'a higher fee needs a yes').toBe(true);
      expect(changes?.items.map(({ kind }) => kind)).toEqual(['delivery_fee']);
      const kept = await keptBill(customer, stores.main, first.kept!.id);
      expect(amounts({ bill: kept }), 'the customer who is paying').toEqual(amounts(first));
    } finally {
      await takeOffSale(page);
    }
  });

  test('without own fees a store follows the default again', async () => {
    await page.goto(`${FEES}?place=${stores.main.code}`);
    await page.getByRole('button', { name: 'Remove own fees' }).click();
    const question = page.getByRole('dialog');
    await question.getByRole('button', { name: 'Remove own fees' }).click();
    await expect(page.getByText(/^Area Test Main, .* has no own fees any more$/)).toBeVisible();
    const other = await deliveryFeeAt(stores.neighbour);
    await expect.poll(() => deliveryFeeAt(stores.main), IN_A_MINUTE).toBe(other);
  });

  test('a city gets its own cash limit, and cash stays on while nobody can pay online', async () => {
    await page.goto(`${FEES}?tab=cod&edit=${cityId}`);
    const panel = page.getByRole('dialog');
    await panel.getByRole('textbox', { name: /Most to pay/ }).fill('1500');
    await panel.getByRole('textbox', { name: 'Note' }).fill(`${run} cash`);
    await panel.getByRole('button', { name: 'Save' }).click();
    await expect(panel).toHaveCount(0);
    const table = page.getByRole('table', { name: 'Cash on delivery in the cities' });
    await expect(table.getByRole('row').filter({ hasText: 'Test City Areas' })).toContainText(
      '₹1,500'
    );
    const saved = await codOfCity();
    expect(saved).toMatchObject({ own: true, enabled: true, max_order_paise: 150_000 });

    const off = await call(page, 'PUT', `/pricing/cod/cities/${cityId}`, {
      enabled: false,
      max_order_paise: 150_000,
      version: saved.version
    });
    // With online payment live (KAN-87) this may be saved; then the clean-up takes it back.
    if (off.status !== 200) {
      expect(off).toMatchObject({ status: 409, body: { code: 'COD_NEEDS_ONLINE_PAYMENT' } });
      expect((await codOfCity()).enabled).toBe(true);
    }
  });

  test('a vendor gets its own commission rate and loses it again', async () => {
    await page.goto(`${COMMISSION}?rate=new`);
    const panel = page.getByRole('dialog', { name: 'Add vendor rate' });
    await panel.getByRole('combobox').click();
    await page
      .getByPlaceholder(/Search/)
      .last()
      .fill(vendor.name);
    await page.getByRole('option', { name: vendor.name }).click();
    await panel.getByRole('textbox', { name: /Commission/ }).fill('9.5');
    await panel.getByRole('textbox', { name: 'Note' }).fill(`${run} rate`);
    await panel.getByRole('button', { name: 'Save rate' }).click();
    await expect(page.getByText(`${vendor.name} pays 9.5% now`)).toBeVisible();
    await expect(panel).toHaveCount(0);
    expect(await rateOf(vendor.id)).toMatchObject({ own: true, percent: 9.5 });

    await page.goto(`${COMMISSION}?q=${encodeURIComponent(vendor.name)}`);
    await page.getByRole('button', { name: `Actions for ${vendor.name}` }).click();
    await page.getByRole('menuitem', { name: /default/ }).click();
    const question = page.getByRole('dialog');
    await question.getByRole('button', { name: 'Use the default' }).click();
    await expect(page.getByText(`${vendor.name} pays the default now`)).toBeVisible();
    expect((await rateOf(vendor.id)).own).toBe(false);

    await page.goto(`${AUDIT}?actor=${me.id}&action=commission.*`);
    const rows = page.getByRole('table', { name: 'Audit log' }).getByRole('row');
    await expect(rows.nth(1)).toContainText('Deleted');
    await expect(rows.nth(2)).toContainText('Created');
    await expect(rows.nth(2)).toContainText(me.name);
  });
});
