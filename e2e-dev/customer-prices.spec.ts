// KAN-452 (PRC-I4): what customers see and pay, end to end on dev. The numbers are the worked example of qc-backend
// docs/quotes.md: typed from there, never calculated here. Then a price goes up while the goods are in a cart.
// Settings, and what waits for KAN-84 and KAN-85: e2e-dev/README.md
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { billAt, keptBill, shopPrices } from './customer-bill';
import { devEnv, SHOP_URL } from './dev-env';
import { putOnSale, setStorePrice, takeOffSale } from './price-goods';
import { closeTestStores, openTestStores, type TestStore } from './test-area-stores';
import { addCoupon, codeFor, removeCoupons } from './test-coupons';

const NO_STOCK = 'The test store has nothing to sell: stock (KAN-84) is not there yet.';
const FEES = {
  delivery: {
    slabs: [
      { from_paise: 0, fee_paise: 2500 },
      { from_paise: 60_000, fee_paise: 1700 }
    ],
    free_from_paise: 70_000
  },
  charges: {
    small_cart_on: true,
    small_cart_below_paise: 15_000,
    small_cart_fee_paise: 2000,
    handling_on: true,
    handling_fee_paise: 700
  }
};
type Kind = keyof typeof FEES;
type PlaceFees = Record<Kind, { own: boolean; version: number }> & { scope_id: string | null };

test.describe.serial('prices and bill of customers on dev (KAN-452)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let customer: APIRequestContext;
  let stores: { main: TestStore; neighbour: TestStore };
  let goods: Awaited<ReturnType<typeof putOnSale>>;
  const code = codeFor(Date.now(), 'H');

  async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
    const answer = await call(page, method, path, body);
    expect(answer.status, `${method} ${path}: ${JSON.stringify(answer.body)}`).toBeLessThan(300);
    return answer.body?.data as T;
  }
  const place = () => ({ scope_type: 'store', scope_id: stores.main.id });
  const feesNow = async () =>
    (await api<PlaceFees[]>('GET', '/pricing/fees/places')).find(
      ({ scope_id: id }) => id === stores.main.id
    )!;
  async function removeOwnFees() {
    const fees = await feesNow();
    for (const kind of ['delivery', 'charges'] as const) {
      const { own, version } = fees[kind];
      if (own) await api('POST', '/pricing/fees/remove-own', { ...place(), kind, version });
    }
  }
  /** Three packs of 1 kg and one of 5 kg. */
  const cart = () => [
    { pack_size_id: goods.small.id, quantity: 3 },
    { pack_size_id: goods.big.id, quantity: 1 }
  ];
  const bill = (more: Parameters<typeof billAt>[2] = {}) =>
    billAt(customer, stores.main, { items: cart(), coupon_code: code, ...more });

  test.beforeAll(async ({ browser, playwright }) => {
    test.setTimeout(180_000);
    page = await (await browser.newContext()).newPage();
    customer = await playwright.request.newContext();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    stores = await openTestStores(page);
    await removeOwnFees();
    await removeCoupons(page, stores.main);
    const { delivery, charges } = await feesNow();
    await api('PUT', '/pricing/fees/delivery', {
      ...place(),
      ...FEES.delivery,
      version: delivery.version
    });
    await api('PUT', '/pricing/fees/charges', {
      ...place(),
      ...FEES.charges,
      version: charges.version
    });
    await addCoupon(page, stores.main, {
      code,
      type: 'percent',
      amount_paise: null,
      percent: 12,
      max_discount_paise: 10_000,
      min_order_paise: 0
    });
    goods = await putOnSale(page);
    await setStorePrice(page, goods.small.id, stores.main.id, 8950);
    await setStorePrice(page, goods.big.id, stores.main.id, 39_900);
  });
  test.afterAll(async () => {
    test.setTimeout(120_000);
    if (goods) await takeOffSale(page);
    if (stores) {
      await removeOwnFees();
      await removeCoupons(page, stores.main);
      await closeTestStores(page, [stores.main, stores.neighbour]);
    }
    await customer?.dispose();
    await page?.context().close();
  });

  test('the bill is the one worked out by hand', async () => {
    const { lines, bill: amounts } = await bill();
    test.skip(lines[0]?.status === 'not_sold_here', NO_STOCK);
    expect(amounts).toMatchObject({
      item_total_paise: 66_750,
      mrp_total_paise: 75_000,
      coupon_discount_paise: 8000,
      delivery_fee_paise: 1700,
      small_cart_fee_paise: 0,
      handling_fee_paise: 700,
      to_pay_paise: 61_150,
      saving_paise: 16_250,
      free_delivery_missing_paise: 3250
    });
    // The product pages have the same prices as the bill.
    const sizes = [goods.small.id, goods.big.id];
    expect(await shopPrices(customer, stores.main, sizes)).toEqual([8950, 39_900]);
    expect(lines.map(({ price_paise: price }) => price)).toEqual([8950, 39_900]);

    const one = await billAt(customer, stores.main, {
      items: [{ pack_size_id: goods.small.id, quantity: 1 }]
    });
    expect(one.bill).toMatchObject({
      delivery_fee_paise: 2500,
      small_cart_fee_paise: 2000,
      handling_fee_paise: 700,
      to_pay_paise: 14_150
    });
  });

  test('a price that goes up after adding needs a yes, and a started checkout keeps the old one', async () => {
    const first = await bill({ keep_prices: true });
    test.skip(first.lines[0]?.status === 'not_sold_here', NO_STOCK);
    expect(first.kept?.id).toMatch(/^[0-9a-z]{26}$/);
    await setStorePrice(page, goods.small.id, stores.main.id, 9450);

    const seen = first.lines.map(({ price_paise: price }) => price!);
    const now = await bill({
      items: cart().map((item, n) => ({ ...item, seen_price_paise: seen[n] })),
      seen_fees: first.fees
    });
    expect(now.bill).toMatchObject({ coupon_discount_paise: 8100, to_pay_paise: 62_550 });
    expect(now.changes).toMatchObject({
      needs_yes: true,
      to_pay_before_paise: 61_150,
      items: [{ kind: 'item', before_paise: 8950, now_paise: 9450 }]
    });
    expect(await keptBill(customer, stores.main, first.kept!.id)).toEqual(first.bill);
  });

  test('the shop starts no checkout for an empty cart', async () => {
    // Every new visitor has one, so this also shows that the shop has the route. The cart page itself waits for KAN-85.
    const shop = await page.context().browser()!.newContext({ baseURL: SHOP_URL });
    try {
      const answer = await shop.request.post('/api/cart/checkout', {
        data: { toPayPaise: 0 },
        headers: { Origin: new URL(SHOP_URL).origin }
      });
      expect(answer.status()).toBe(409);
      expect(await answer.json()).toMatchObject({ code: 'CART_NOT_READY' });
    } finally {
      await shop.close();
    }
  });
});
