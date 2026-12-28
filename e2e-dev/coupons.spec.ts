// KAN-451 (PRC-I3): coupons end to end on dev. Staff add a coupon on the screen, customers use it, each reason why a coupon
// does not work arrives as its own code, and the usage report counts the orders. The coupons only work in the test stores.
// Settings, and what waits for KAN-84, KAN-85 and KAN-86: e2e-dev/README.md
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { cancelOrder, newId, placeOrder, type CouponOrder } from './coupon-orders';
import { billAt, checkCoupon, listedCoupons } from './customer-bill';
import { newCustomer, type TestCustomer } from './customer-login';
import { devEnv, SHOP_URL } from './dev-env';
import { putOnSale, setStorePrice, takeOffSale } from './price-goods';
import { closeTestStores, openTestStores, type TestStore } from './test-area-stores';
import {
  addCoupon,
  codeFor,
  findCoupon,
  removeCoupons,
  switchOff,
  type TestCoupon
} from './test-coupons';

const COUPONS = '/dashboard/pricing/coupons';
const NO_STOCK = 'The test store has nothing to sell: stock (KAN-84) is not there yet.';
/** A cart of 327 rupees: 20% are 65.40, rounded down to 65. */
const CART = 32_700;
const SAVING = 6_500;

/** A day in India, as the date field wants it. */
const dayFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 3600_000).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata'
  });

test.describe.serial('coupons on dev (KAN-451)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let customer: APIRequestContext;
  let stores: { main: TestStore; neighbour: TestStore };
  let cityId: string;
  let neha: TestCustomer;
  let ending: { id: string; code: string; until: number };
  const run = Date.now();
  const percentCode = codeFor(run, 'P');

  const check = (code: string, total = CART, at = stores.main, token?: string) =>
    checkCoupon(customer, at, code, total, token);
  const order = (customerId: string): CouponOrder => ({
    id: newId(),
    number: `E2E-${run}-${Math.random().toString(36).slice(2, 6)}`,
    customerId,
    code: percentCode,
    storeId: stores.main.id,
    cityId,
    itemTotalPaise: CART
  });
  /** A number of the report. */
  const tile = (label: string) =>
    page
      .locator('dl[aria-label="Coupon usage"] > div')
      .filter({ has: page.getByText(label, { exact: true }) })
      .locator('dd')
      .first();

  test.beforeAll(async ({ browser, playwright }) => {
    test.setTimeout(180_000);
    page = await (await browser.newContext()).newPage();
    customer = await playwright.request.newContext();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    stores = await openTestStores(page);
    const store = await call(page, 'GET', `/stores/${stores.main.id}`);
    cityId = store.body.data.city.id;
    await removeCoupons(page, stores.main);
    neha = await newCustomer(customer);
    // A coupon can't be made with an end in the past, so this one ends while the first tests run.
    const minute = 60_000;
    const until = Math.ceil((Date.now() + 5_000) / minute) * minute;
    const { id, code } = await addCoupon(page, stores.main, {
      code: codeFor(run, 'END'),
      ends_at: new Date(until - minute).toISOString()
    });
    ending = { id, code, until };
  });
  test.afterAll(async () => {
    test.setTimeout(120_000);
    if (stores) {
      await removeCoupons(page, stores.main);
      await closeTestStores(page, [stores.main, stores.neighbour]);
    }
    await customer?.dispose();
    await page?.context().close();
  });

  test('a coupon added on the screen works for customers of its store at once', async () => {
    await page.goto(`${COUPONS}/new`);
    await page.getByRole('textbox', { name: /^Code/ }).fill(percentCode.toLowerCase());
    await page.getByRole('radio', { name: 'Percentage' }).click();
    await page.getByRole('textbox', { name: /^Percent off/ }).fill('20');
    await page.getByRole('textbox', { name: /^At most/ }).fill('100');
    await page.getByRole('textbox', { name: /^From an item total/ }).fill('199');
    await page.getByLabel(/^Starts( \*)?$/).fill(dayFromNow(0));
    await page.getByLabel(/^Ends( \*)?$/).fill(dayFromNow(1));
    await page.getByRole('textbox', { name: /^Orders in total/ }).fill('2');
    await page.getByRole('textbox', { name: /^Orders for each customer/ }).fill('1');
    await page.getByRole('radio', { name: 'Chosen stores' }).click();
    await page.getByRole('combobox', { name: /Add a store/ }).click();
    await page
      .getByPlaceholder(/Search store/)
      .last()
      .fill(stores.main.name);
    await page.getByRole('option', { name: new RegExp(stores.main.name) }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Add coupon' }).click();
    await page.getByRole('button', { name: 'Add and go live' }).click();
    await expect(page.getByText(`${percentCode} is added and live now`)).toBeVisible();
    const row = page.getByRole('table', { name: 'Coupons' }).getByRole('row');
    await expect(row.filter({ hasText: percentCode })).toContainText('20% off, up to ₹100');

    expect(await listedCoupons(customer, stores.main, CART)).toContain(percentCode);
    expect(await listedCoupons(customer, stores.neighbour, CART)).not.toContain(percentCode);
    // Customers type small letters and spaces.
    const typed = `${percentCode.slice(0, 5)} ${percentCode.slice(5)}`.toLowerCase();
    expect(await check(typed)).toMatchObject({ works: true, saving_paise: SAVING, problem: null });
    // 20% of 1,000 rupees would be 200.
    expect(await check(percentCode, 100_000)).toMatchObject({ saving_paise: 10_000 });
  });

  test('the coupon lowers the amount to pay of a cart', async () => {
    test.setTimeout(150_000);
    const { small } = await putOnSale(page);
    try {
      await setStorePrice(page, small.id, stores.main.id, 9000);
      const items = [{ pack_size_id: small.id, quantity: 3 }];
      const without = await billAt(customer, stores.main, { items });
      test.skip(without.lines[0]?.status === 'not_sold_here', NO_STOCK);
      const { bill, coupon } = await billAt(customer, stores.main, {
        items,
        coupon_code: percentCode
      });
      expect(coupon).toMatchObject({ works: true, discount_paise: 5400, problem: null });
      expect(bill.item_total_paise).toBe(27_000);
      expect(bill.coupon_discount_paise).toBe(5400);
      expect(bill.to_pay_paise).toBe(without.bill.to_pay_paise - 5400);

      const tooSmall = await billAt(customer, stores.main, {
        items: [{ pack_size_id: small.id, quantity: 1 }],
        coupon_code: percentCode
      });
      expect(tooSmall.bill.coupon_discount_paise).toBe(0);
      expect(tooSmall.coupon?.problem).toMatchObject({
        code: 'COUPON_MIN_ORDER',
        missing_paise: 10_900
      });
    } finally {
      await takeOffSale(page);
    }
  });

  test('a coupon that does not work says why', async () => {
    const later = await addCoupon(page, stores.main, {
      code: codeFor(run, 'LATE'),
      starts_at: new Date(Date.now() + 3600_000).toISOString()
    });
    const off = await addCoupon(page, stores.main, { code: codeFor(run, 'OFF') });
    expect(await check(off.code)).toMatchObject({ works: true, saving_paise: 5000 });
    await switchOff(page, off);

    expect((await check(percentCode, 19_800)).problem).toMatchObject({
      code: 'COUPON_MIN_ORDER',
      min_order_paise: 19_900,
      missing_paise: 100
    });
    const reasonOf = async (code: string, at = stores.main) =>
      (await check(code, CART, at)).problem?.code;
    expect(await reasonOf(later.code)).toBe('COUPON_NOT_STARTED');
    expect(await reasonOf(off.code)).toBe('COUPON_INACTIVE');
    expect(await reasonOf(percentCode, stores.neighbour)).toBe('COUPON_NOT_HERE');
    expect(await reasonOf(codeFor(run, 'NO'))).toBe('COUPON_NOT_FOUND');

    await page.waitForTimeout(Math.max(0, ending.until - Date.now()) + 1_000);
    const { works, problem } = await check(ending.code);
    expect(works).toBe(false);
    expect(problem?.code).toBe('COUPON_EXPIRED');
    expect(Date.parse(problem!.ends_at!)).toBe(ending.until - 1_000);
  });

  test('the shop passes the reason on', async () => {
    // The page has no coupon field while the cart is empty (KAN-85), but its own API already answers.
    const shop = await page.context().browser()!.newContext({ baseURL: SHOP_URL });
    try {
      const post = async (path: string, data: unknown) => {
        const answer = await shop.request.post(path, {
          data,
          headers: { Origin: new URL(SHOP_URL).origin }
        });
        expect(answer.ok(), await answer.text()).toBe(true);
        return answer.json();
      };
      const { latitude, longitude } = stores.main;
      await post('/api/location', {
        point: { latitude, longitude },
        place: { area: 'Test Area', city: 'Lakshadweep', pincode: '682555' }
      });
      expect(await post('/api/cart/coupon', { code: percentCode })).toMatchObject({
        code: percentCode,
        savingPaise: 0,
        problem: { code: 'COUPON_MIN_ORDER', missing_paise: 19_900 }
      });
      expect(await post('/api/cart/coupon', { code: ending.code })).toMatchObject({
        problem: { code: 'COUPON_EXPIRED' }
      });
    } finally {
      await shop.close();
    }
  });

  test('orders count in the usage report, and both limits hold', async () => {
    expect((await check(percentCode, CART, stores.main, neha.accessToken)).works).toBe(true);
    const first = order(neha.id);
    expect(placeOrder(first)).toBe(SAVING);
    const { id, used_count: used }: TestCoupon = await findCoupon(page, percentCode);
    expect(used).toBe(1);

    await page.goto(`${COUPONS}/report`);
    const all = page.getByRole('table', { name: 'Usage of each coupon' });
    const cells = all.getByRole('row').filter({ hasText: percentCode }).getByRole('cell');
    await expect(cells.nth(1)).toHaveText('1');
    await expect(cells.nth(2)).toHaveText('₹65');
    await expect(cells.nth(3)).toHaveText('₹327');
    await all.getByRole('button', { name: percentCode }).click();
    await expect(page).toHaveURL(new RegExp(`coupon=${id}`));
    await expect(tile('Orders with a coupon')).toHaveText('1');
    await expect(tile('Discount given')).toHaveText('₹65');
    const uses = page.getByRole('table', { name: 'Orders with this coupon' });
    const use = uses.getByRole('row').filter({ hasText: first.number });
    await expect(use).toContainText(stores.main.name);
    await expect(use).toContainText('Counted');

    // Once for each customer.
    const again = await check(percentCode, CART, stores.main, neha.accessToken);
    expect(again.problem).toMatchObject({ code: 'COUPON_ALREADY_USED', limit: 1 });
    expect(placeOrder(order(neha.id))).toBe('COUPON_ALREADY_USED');

    // Two orders in total.
    const second = order(newId());
    expect(placeOrder(second)).toBe(SAVING);
    expect((await check(percentCode)).problem).toMatchObject({ code: 'COUPON_USED_UP', limit: 2 });
    expect(placeOrder(order(newId()))).toBe('COUPON_USED_UP');
    expect(await listedCoupons(customer, stores.main, CART)).not.toContain(percentCode);
    await page.reload();
    await expect(tile('Orders with a coupon')).toHaveText('2');
    await expect(tile('Discount given')).toHaveText('₹130');

    // A cancelled order gives its use back.
    expect(cancelOrder(second.id)).toBe(true);
    await page.reload();
    await expect(tile('Orders with a coupon')).toHaveText('1');
    await expect(tile('Given back')).toHaveText('1');
    expect((await check(percentCode)).works).toBe(true);
  });
});
