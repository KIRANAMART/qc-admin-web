// KAN-268 (STR-I2): dark stores end to end on dev, with Google Maps.
// The super admin searches an address, places the pin on the map, creates the store, is stopped
// when adding it again, moves the pin, gives it an area and timings, opens and closes it and reads
// the change history. Then they pick the store for a store manager in Roles and access.
// Data: every run leaves one store "Test Store <letters>" (stores are never deleted), closed, at a
// random point at sea in "Test City Stores" (Coming soon, made once), so no customer can order there.
import { expect, test, type Page } from '@playwright/test';
import { devEnv } from './dev-env';

const STORES = '/dashboard/stores';
/** Its centre is at sea, 38 km west of Kavaratti, so a pin on that island is still allowed. */
const CITY = {
  name: 'Test City Stores',
  code: 'ZZY',
  state: 'Lakshadweep',
  latitude: 10.6,
  longitude: 72.3,
  expected_launch_on: null
};
const KAVARATTI = { latitude: 10.57, longitude: 72.64, pincode: '682555' };
const MANAGER = { name: 'Store Scope', email: 'e2e-store-scope@kiranamart.test' };

interface Row {
  id: string;
  code: string;
  email: string;
}
interface Point {
  latitude: number;
  longitude: number;
}

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** Same-origin call through the admin BFF, only for what has no screen yet or prepares data. */
async function api<T>(page: Page, method: string, path: string, body?: unknown): Promise<T> {
  return page.evaluate(
    async ({ method, path, body }) => {
      const res = await fetch(`/api/backend/admin/v1${path}`, {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
      return ((await res.json()) as { data: unknown }).data;
    },
    { method, path, body }
  ) as Promise<T>;
}

async function ensureCity(page: Page): Promise<Row> {
  const found = await api<Row[]>(page, 'GET', `/stores/cities?per_page=100&search=${CITY.code}`);
  return (
    found.find((city) => city.code === CITY.code) ??
    (await api<Row>(page, 'POST', '/stores/cities', CITY))
  );
}

async function ensureManager(page: Page): Promise<Row> {
  const query = `/access/users?q=${encodeURIComponent(MANAGER.email)}`;
  const found = (await api<Row[]>(page, 'GET', query)).find((row) => row.email === MANAGER.email);
  if (found) return found;
  const role = (await api<Row[]>(page, 'GET', '/access/roles')).find(
    (row) => row.code === 'store_manager'
  );
  const scope = { level: 'stores', city_ids: ['none-yet'], store_ids: ['none-yet'] };
  const user = await api<Row>(page, 'POST', '/access/users', {
    ...MANAGER,
    role_ids: [role!.id],
    scope
  });
  return user;
}

const letters = () =>
  Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join(
    ''
  );
const between = (min: number, max: number) =>
  Number((min + Math.random() * (max - min)).toFixed(5));
const map = (page: Page) => page.getByLabel(/^Map pin/);
const pinText = (page: Page) => page.getByText(/^\d+\.\d+, \d+\.\d+\./);

/** The pin as the form shows it, "10.6, 72.3. Moved 40 m. Drag ...". */
async function pinOf(page: Page): Promise<Point> {
  const [latitude, longitude] = (await pinText(page).innerText()).match(/\d+\.\d+/g)!.map(Number);
  return { latitude: latitude!, longitude: longitude! };
}

/** Clicks a bit right of the middle, where neither the pin nor a button of the map is. */
async function clickMap(page: Page) {
  const box = (await map(page).boundingBox())!;
  await map(page).click({ position: { x: box.width / 2 + 60, y: box.height / 2 + 20 } });
}

test.describe.serial('dark stores on dev (KAN-268)', () => {
  const name = `Test Store ${letters()}`;
  let storeId = '';
  let code = '';
  let city: Row;
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    city = await ensureCity(page);
  });
  test.afterAll(() => page.context().close());

  async function fillNewStore() {
    await page.goto(`${STORES}/new`);
    await page.getByLabel(/Store name/).fill(name);
    await page.getByRole('combobox', { name: /City/ }).click();
    await page.getByPlaceholder('Search cities').fill(CITY.name);
    await page.getByRole('option', { name: CITY.name }).click();
    await page.getByLabel(/Building and street/).fill('Test jetty 1');
    await page.getByLabel(/^Area/).fill('Test Area');
    await page.getByLabel(/Contact person/).fill('E2E Contact');
    await page.getByLabel(/^Phone/).fill('9800000268');
  }

  async function typeLocation(point: Point) {
    await page.getByRole('button', { name: 'Type the location instead' }).click();
    await page.getByLabel(/Latitude/).fill(String(point.latitude));
    await page.getByLabel(/Longitude/).fill(String(point.longitude));
    await page.getByRole('button', { name: 'Use the map' }).click();
    await expect(map(page)).toBeVisible();
  }

  test('address search and map pin place a new store', async () => {
    await fillNewStore();
    await expect(map(page)).toBeVisible();
    if (devEnv.mapProvider() === 'google') {
      await expect(map(page).locator('.gm-style')).toBeVisible();
    }

    // The search moves the pin and fills the pincode.
    await page.getByLabel('Search address or place').fill('Kavaratti');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page
      .getByRole('list', { name: 'Addresses found' })
      .getByRole('button', { name: /Kavaratti/ })
      .first()
      .click();
    const found = await pinOf(page);
    expect(Math.abs(found.latitude - KAVARATTI.latitude)).toBeLessThan(0.05);
    expect(Math.abs(found.longitude - KAVARATTI.longitude)).toBeLessThan(0.05);
    await expect(page.getByLabel(/Pincode/)).toHaveValue(KAVARATTI.pincode);

    // Every run needs its own place at sea: areas may not overlap. The last bit is a click.
    const typed = { latitude: between(10.4, 10.8), longitude: between(72.05, 72.35) };
    await typeLocation(typed);
    await clickMap(page);
    await expect(pinText(page)).not.toContainText(`${typed.latitude}, ${typed.longitude}`);
    const placed = await pinOf(page);
    expect(Math.abs(placed.latitude - typed.latitude)).toBeLessThan(0.01);
    expect(Math.abs(placed.longitude - typed.longitude)).toBeLessThan(0.01);
    await page.getByRole('button', { name: 'Create store' }).click();

    await expect(page.getByText(new RegExp(`${name} added as ${CITY.code}-\\d+`))).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${STORES}/[0-9a-z]{26}$`));
    storeId = new URL(page.url()).pathname.split('/').at(-1)!;
    const saved = await api<Point & Row>(page, 'GET', `/stores/${storeId}`);
    expect({ latitude: saved.latitude, longitude: saved.longitude }).toEqual(placed);
    code = saved.code;
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.getByLabel(`Map pin of ${name}`)).toBeVisible();
    // No area and no timings yet: it can't open.
    await expect(page.getByRole('switch', { name: 'Taking orders' })).toBeDisabled();
  });

  test('the same store again is refused; an edit moves the pin', async () => {
    await fillNewStore();
    await page.getByLabel(/Pincode/).fill(KAVARATTI.pincode);
    await typeLocation({ latitude: CITY.latitude, longitude: CITY.longitude });
    await page.getByRole('button', { name: 'Create store' }).click();
    await expect(page.getByText(`This store name is taken in ${CITY.name}.`)).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await page.getByRole('link', { name: `Open ${code}` }).click();
    await expect(page).toHaveURL(new RegExp(`${STORES}/${storeId}$`));

    await page.goto(`${STORES}/${storeId}/edit`);
    const before = await pinOf(page);
    await expect(map(page)).toBeVisible();
    if (devEnv.mapProvider() === 'google') {
      await expect(map(page).locator('gmp-advanced-marker')).toHaveCount(1);
    }
    await clickMap(page);
    await expect(page.getByText(/Moved \d+ m\./)).toBeVisible();
    const after = await pinOf(page);
    expect(after).not.toEqual(before);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();
    const saved = await api<Point>(page, 'GET', `/stores/${storeId}`);
    expect({ latitude: saved.latitude, longitude: saved.longitude }).toEqual(after);
  });

  test('with an area and timings the store opens and closes', async () => {
    // The screens of these two are tested in service-areas.spec.ts (KAN-269). A triangle of about 60 m.
    const { latitude, longitude } = await api<Point>(page, 'GET', `/stores/${storeId}`);
    const corner = (north: number, east: number) => ({
      latitude: Number((latitude + north).toFixed(6)),
      longitude: Number((longitude + east).toFixed(6))
    });
    await api(page, 'PUT', `/stores/${storeId}/service-area`, {
      mode: 'shape',
      points: [corner(0.0003, 0), corner(-0.0003, 0.0003), corner(-0.0003, -0.0003)],
      version: null
    });
    const day = { mode: 'all_day', opens_at: null, closes_at: null };
    const days = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, ...day }));
    await api(page, 'PUT', `/stores/${storeId}/timings`, { days, version: null });

    await page.goto(`${STORES}/${storeId}`);
    const toggle = page.getByRole('switch', { name: 'Taking orders' });
    const dialog = page.getByRole('dialog');
    await toggle.click();
    await dialog.getByRole('button', { name: 'Open store' }).click();
    await expect(page.getByText(`${name} is open`)).toBeVisible();
    await expect(toggle).toBeChecked();

    await toggle.click();
    await dialog.getByRole('combobox', { name: /Reason/ }).click();
    await page.getByRole('option', { name: 'Bad weather' }).click();
    await dialog.getByRole('button', { name: 'Close store' }).click();
    await expect(page.getByText(`${name} is closed`)).toBeVisible();
    await expect(toggle).not.toBeChecked();

    // The list and the change history show what the backend saved.
    await page.goto(`${STORES}?q=${encodeURIComponent(name)}`);
    const row = page
      .getByRole('table', { name: 'Dark stores' })
      .getByRole('row')
      .filter({ has: page.getByRole('link', { name, exact: true }) });
    await expect(row).toContainText(code);
    await expect(row).toContainText('Closed');
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'View change history' }).click();
    const log = page.getByRole('table', { name: 'Audit log' });
    for (const action of ['Created', 'Updated', 'Opened', 'Closed']) {
      await expect(log.getByRole('row').filter({ hasText: action }).first()).toBeVisible();
    }
  });

  test('the store can be picked for a store manager in Roles and access', async () => {
    const manager = await ensureManager(page);
    await page.goto(`/dashboard/access/users/${manager.id}`);
    await page.getByRole('button', { name: 'Roles and access' }).click();
    const panel = page.getByRole('dialog');
    const thisCity = panel.getByRole('checkbox', { name: CITY.name, exact: true });
    await expect(thisCity).toBeVisible();
    // From the first run on the city is ticked already; the made-up id goes.
    const madeUp = panel.getByRole('checkbox', { name: 'none-yet' }).first();
    if ((await madeUp.count()) > 0) await madeUp.click();
    if (!(await thisCity.isChecked())) await thisCity.click();
    const search = panel.getByLabel('Search stores');
    const thisStore = panel.getByRole('checkbox', { name, exact: true });
    await expect(thisStore).toBeAttached();
    if (await search.isVisible()) await search.fill(name);
    await thisStore.click();
    await panel.getByRole('button', { name: 'Save access' }).click();
    await expect(page.getByText(`Access saved for ${MANAGER.name}`)).toBeVisible();

    const user = await api<{ scope: { city_ids: string[]; store_ids: string[] } }>(
      page,
      'GET',
      `/access/users/${manager.id}`
    );
    expect(user.scope.city_ids).toEqual([city.id]);
    expect(user.scope.store_ids).toContain(storeId);
  });
});
