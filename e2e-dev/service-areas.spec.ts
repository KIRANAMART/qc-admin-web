// KAN-269 (STR-I3): service area and timings end to end on dev, and what customers get.
// The super admin draws an area on the map, trims one that overlaps, and sets hours and a closure.
// After every save the public serviceability check must follow. It also meets the answers that only
// the real backend gives: an overlap this page did not know of, and an area someone else saved first.
// Data: "Test City Areas" with two stores at sea, made once. The city is live only during a run.
// Weekdays are Indian time: don't start it in the last minutes before midnight in India.
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { signIn } from './admin';
import { devEnv } from './dev-env';
import { offsetFrom, placeFrom, type Point } from './geo';
import { checkPlace } from './serviceability';
import {
  areaOf,
  closeTestStores,
  MAIN,
  NEIGHBOUR,
  openTestStores,
  saveRadius,
  type TestStore
} from './test-area-stores';

const INDIA = 'Asia/Kolkata';
const DAY_MS = 24 * 3600 * 1000;
const weekday = (at: number) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: INDIA }).format(at);
const isoDay = (at: number) =>
  new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: INDIA }).format(at);

test.describe.serial('service areas and timings on dev (KAN-269)', () => {
  let stores: { main: TestStore; neighbour: TestStore };
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  /** Without any session, like a customer who has not signed in. */
  let customer: APIRequestContext;

  test.beforeAll(async ({ browser, playwright }) => {
    page = await (await browser.newContext({ timezoneId: INDIA })).newPage();
    customer = await playwright.request.newContext();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    stores = await openTestStores(page);
  });
  test.afterAll(async () => {
    try {
      await closeTestStores(page, stores ? [stores.main, stores.neighbour] : []);
    } finally {
      await customer?.dispose();
      await page.context().close();
    }
  });

  /** What a customer gets this many km east and north of the main store. */
  const customerAt = (east: number, north: number) =>
    checkPlace(customer, placeFrom(MAIN, east, north));
  const servedBy = (store: { name: string }) => ({
    serviceable: true,
    reason: null,
    store: { name: store.name }
  });
  const OUTSIDE = { serviceable: false, reason: 'outside', store: null };

  const radius = () => page.getByLabel('Radius in km');
  const saveArea = () => page.getByRole('button', { name: 'Save area' });
  const saved = () => page.getByText('Service area saved');
  const corners = () => page.getByRole('button', { name: /^Point \d+ of \d+$/ });

  async function openArea() {
    await page.goto(`/dashboard/stores/${stores.main.id}/area`);
    await expect(page.getByTestId('area-map')).toBeAttached({ timeout: 30_000 });
    if (devEnv.mapProvider() === 'google') {
      await expect(page.getByRole('group', { name: /^Map of/ }).locator('.gm-style')).toBeVisible();
    }
  }

  const middleOf = async (locator: Locator) => {
    const box = (await locator.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  /** The store is in the middle of the map. */
  const storeOnMap = () => middleOf(page.getByRole('group', { name: /^Map of/ }));

  /** Pixels per km, read from the handle on the edge of the circle once the map stands still. */
  async function pixelsPerKm(): Promise<number> {
    const handle = page.getByRole('slider', { name: 'Radius on the map' });
    const km = Number(await radius().inputValue());
    await expect(handle).toHaveAttribute('aria-valuenow', String(km));
    let last = NaN;
    await expect
      .poll(async () => {
        const [before, now] = [last, (await middleOf(handle)).x - (await storeOnMap()).x];
        last = now;
        return Math.abs(now - before);
      })
      .toBeLessThan(0.5);
    return last / km;
  }

  test('a drawn area is saved, loads again, and decides who can order', async () => {
    expect(await customerAt(0, 0.3)).toMatchObject(servedBy(MAIN));
    expect(await customerAt(0, 1.4)).toMatchObject(OUTSIDE);

    await openArea();
    await expect(radius()).toHaveValue('0.5');
    // The map zooms out for this circle, so the shape below fits on it.
    await radius().fill('2.5');
    const scale = await pixelsPerKm();
    const store = await storeOnMap();
    await page.getByRole('button', { name: 'Draw shape' }).click();
    await page.getByRole('button', { name: 'Clear' }).click();
    // Km east and north. Not a regular shape: a mirrored or turned one must not pass.
    const drawn = [
      [-1.2, 1.8],
      [0.6, 1.6],
      [1.9, 0.4],
      [1.1, -1.1],
      [-1.6, -0.7]
    ] as const;
    for (const [i, [east, north]] of drawn.entries()) {
      await page.mouse.click(store.x + east * scale, store.y - north * scale);
      await expect(
        page.getByText(`${i + 1} ${i === 0 ? 'point' : 'points'} placed.`)
      ).toBeVisible();
      // Google Maps takes a second click within half a second for a double click, also elsewhere.
      if (devEnv.mapProvider() === 'google') await page.waitForTimeout(600);
    }
    await expect(saveArea()).toBeDisabled();
    await page.getByRole('button', { name: 'Close the shape' }).click();
    await expect(corners()).toHaveCount(drawn.length);
    await saveArea().click();
    await expect(saved()).toBeVisible();

    const area = (await areaOf(page, stores.main))!;
    expect(area.mode).toBe('shape');
    expect(area.points).toHaveLength(drawn.length);
    // The backend may start with another corner. A click is a few pixels exact.
    const offsets = area.points.map((point) => offsetFrom(MAIN, point));
    for (const [east, north] of drawn) {
      const nearest = Math.min(...offsets.map((o) => Math.hypot(o.east - east, o.north - north)));
      expect(nearest, `corner ${east}, ${north}`).toBeLessThan(0.05);
    }

    // After a reload the corners stand where the backend has them, at one scale for all of them.
    await openArea();
    await expect(corners()).toHaveCount(drawn.length);
    await expect(page.getByText(/^5 points, .* Saved /)).toBeVisible();
    const middle = await storeOnMap();
    const scales = [];
    for (const [i, { east, north }] of offsets.entries()) {
      const corner = await middleOf(page.getByRole('button', { name: `Point ${i + 1} of 5` }));
      const [x, y] = [corner.x - middle.x, middle.y - corner.y];
      expect(Math.abs(Math.atan2(y, x) - Math.atan2(north, east))).toBeLessThan(0.05);
      scales.push(Math.hypot(x, y) / Math.hypot(east, north));
    }
    expect(Math.max(...scales) / Math.min(...scales)).toBeLessThan(1.05);

    expect(await customerAt(0, 1.4)).toMatchObject(servedBy(MAIN));
    expect(await customerAt(1.6, 0.4)).toMatchObject(servedBy(MAIN));
    // Same distance, but outside the drawn line.
    expect(await customerAt(0, -1.4)).toMatchObject(OUTSIDE);
    expect(await customerAt(1.6, 1.4)).toMatchObject(OUTSIDE);
  });

  test('an overlap is trimmed to the border of the neighbour', async () => {
    await page.getByRole('button', { name: 'Radius', exact: true }).click();
    await page.getByRole('button', { name: 'Use a radius' }).click();
    await radius().fill('4');
    const overlap = page
      .getByRole('alert')
      .filter({ hasText: `Overlaps ${NEIGHBOUR.name} (${stores.neighbour.code})` });
    await expect(overlap).toBeVisible();
    await expect(saveArea()).toBeDisabled();
    await page.getByRole('button', { name: 'Trim to fit' }).click();
    await expect(overlap).toHaveCount(0);
    await saveArea().click();
    // The real check of the backend (PostGIS) agrees with the cut made in the browser.
    await expect(page.getByText(/^\d+ points, .* Saved /)).toBeVisible();

    expect(await customerAt(2.8, 0)).toMatchObject(servedBy(MAIN));
    expect(await customerAt(3.2, 0)).toMatchObject(servedBy(NEIGHBOUR));
    expect(await customerAt(-3.8, 0)).toMatchObject(servedBy(MAIN));
  });

  test('a smaller area asks first; the backend stops what this page did not know', async () => {
    await page.getByRole('button', { name: 'Radius', exact: true }).click();
    await page.getByRole('button', { name: 'Use a radius' }).click();
    await radius().fill('1');
    await saveArea().click();
    await page.getByRole('button', { name: 'Save smaller area' }).click();
    await expect(page.getByText(/ Saved .* by /)).toBeVisible();
    expect(await customerAt(0.8, 0)).toMatchObject(servedBy(MAIN));
    expect(await customerAt(2.8, 0)).toMatchObject(OUTSIDE);

    // The neighbour grows to 1.5 km from this store while the page is open.
    await saveRadius(page, stores.neighbour, 4.5);
    await radius().fill('2');
    await expect(saveArea()).toBeEnabled();
    await saveArea().click();
    // Refused; the areas around are loaded again and the overlap shows on the map.
    await expect(page.getByRole('alert').filter({ hasText: NEIGHBOUR.name })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Trim to fit' })).toBeVisible();
    await expect(saveArea()).toBeDisabled();
    expect(await customerAt(0, 1.5)).toMatchObject(OUTSIDE);

    // Someone else saves this area first.
    await saveRadius(page, stores.main, 1.2);
    await radius().fill('1.4');
    await saveArea().click();
    await expect(page.getByText('This area was updated by someone else.')).toBeVisible();
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(radius()).toHaveValue('1.2');
  });

  test('hours: a closed day stops the orders until the next opening', async () => {
    const today = weekday(Date.now());
    const tomorrow = weekday(Date.now() + DAY_MS);
    await page.getByRole('link', { name: 'Timings' }).click();
    await expect(page.getByText('Taking orders.')).toBeVisible();
    await page.getByRole('switch', { name: `${today} open` }).click();
    await page.getByRole('checkbox', { name: `${tomorrow} 24 hours` }).click();
    await page.getByLabel(`${tomorrow} opens`).selectOption('06:15');
    await page.getByLabel(`${tomorrow} closes`).selectOption('22:30');
    await page.getByRole('button', { name: 'Save hours' }).click();
    await page.getByRole('button', { name: 'Save and stop orders' }).click();
    await expect(page.getByText('Hours saved')).toBeVisible();
    await expect(page.getByText(/Opens at 06:15 tomorrow/)).toBeVisible();

    const closed = await customerAt(0.8, 0);
    expect(closed).toMatchObject({ serviceable: false, reason: 'closed', closure_name: null });
    expect(closed.store?.name).toBe(MAIN.name);
    expect(Date.parse(closed.next_opening_at!)).toBe(
      Date.parse(`${isoDay(Date.now() + DAY_MS)}T06:15:00+05:30`)
    );
    // The hours of one store don't touch the other one.
    expect(await customerAt(6, 0)).toMatchObject(servedBy(NEIGHBOUR));

    await page.reload();
    await expect(page.getByRole('switch', { name: `${today} open` })).not.toBeChecked();
    await expect(page.getByLabel(`${tomorrow} opens`)).toHaveValue('06:15');
    await expect(page.getByLabel(`${tomorrow} closes`)).toHaveValue('22:30');
    await page.getByRole('switch', { name: `${today} open` }).click();
    await page.getByRole('checkbox', { name: `${today} 24 hours` }).click();
    await page.getByRole('button', { name: 'Save hours' }).click();
    await expect(page.getByText('Taking orders.')).toBeVisible();
    expect(await customerAt(0.8, 0)).toMatchObject(servedBy(MAIN));
  });

  test('a closure for today stops the orders, ending it starts them again', async () => {
    const name = 'E2E holiday';
    await page.getByRole('button', { name: 'Add closure' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/^Name/).fill(name);
    await dialog.getByLabel(/^First day/).click();
    await page.getByRole('button', { name: /^Today/ }).click();
    await dialog.getByRole('button', { name: 'Add closure' }).click();
    await page.getByRole('button', { name: 'Close today' }).click();
    await expect(page.getByText(`${name} added`)).toBeVisible();
    await expect(page.getByText(`Closed today for ${name}.`)).toBeVisible();
    const closed = await customerAt(0.8, 0);
    expect(closed).toMatchObject({ serviceable: false, reason: 'closed', closure_name: name });

    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'End now' }).click();
    await page.getByRole('button', { name: 'End closure' }).click();
    await expect(page.getByText(`${name} removed`)).toBeVisible();
    await expect(page.getByText('Taking orders.')).toBeVisible();
    expect(await customerAt(0.8, 0)).toMatchObject(servedBy(MAIN));
  });

  test('the change history of the store has every step', async () => {
    await page.goto(`/dashboard/stores?q=${encodeURIComponent(MAIN.name)}`);
    await page.getByRole('button', { name: `Actions for ${MAIN.name}` }).click();
    await page.getByRole('menuitem', { name: 'View change history' }).click();
    const log = page.getByRole('table', { name: 'Audit log' });
    // Newest first, so these are the last steps of this run.
    const steps = ['Closure removed', 'Closure added', 'Hours saved', 'Hours saved'];
    for (const [i, step] of [...steps, 'Service area saved'].entries()) {
      // Row 0 is the head of the table.
      await expect(log.getByRole('row').nth(i + 1)).toContainText(step);
    }
  });
});
