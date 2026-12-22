// KAN-267 (STR-I1): cities end to end on dev.
// The super admin adds a city in the real form, edits it, sees both in the list, meets the real
// backend's answers (name taken, not ready to go live, changed by someone else), makes the test
// city head responsible for it and reads the change history. The city head then sees only that
// city, can edit it, and can neither add one nor open another one.
// Data: every run leaves one "Test City <letters>" (cities are never deleted), Coming soon and out
// at sea west of Lakshadweep, so no customer location is near it. "Test City Other" is made once.
import { expect, test, type Page } from '@playwright/test';
import { devEnv } from './dev-env';

const CITIES = '/dashboard/stores/cities';
const OTHER = { name: 'Test City Other', code: 'ZZZ' };
const AT_SEA = { state: 'Lakshadweep', latitude: 10.5, longitude: 70 };

interface City {
  id: string;
  name: string;
  code: string;
  version: number;
}

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** Same-origin call through the admin BFF, only to prepare data; the test itself uses the screens. */
async function api<T>(page: Page, method: string, path: string, body?: unknown): Promise<T> {
  return page.evaluate(
    async ({ method, path, body }) => {
      const res = await fetch(`/api/backend/admin/v1${path}`, {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
      return res.json();
    },
    { method, path, body }
  ) as Promise<T>;
}

const findCities = async (page: Page, search: string) =>
  (await api<{ data: City[] }>(page, 'GET', `/stores/cities?per_page=100&search=${search}`)).data;

async function ensureOtherCity(page: Page): Promise<City> {
  const found = (await findCities(page, OTHER.code)).find((city) => city.code === OTHER.code);
  if (found) return found;
  const body = { ...OTHER, ...AT_SEA, expected_launch_on: null };
  return (await api<{ data: City }>(page, 'POST', '/stores/cities', body)).data;
}

const letter = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));

/** A free code Zxy (not ZZZ); its letters are also in the city name. */
async function freeCode(page: Page): Promise<string> {
  for (let i = 0; i < 20; i += 1) {
    const code = `Z${letter()}${letter()}`;
    if (code !== OTHER.code && (await findCities(page, code)).length === 0) return code;
  }
  throw new Error('No free test code found (Zxy). Are there hundreds of test cities?');
}

const cityRow = (page: Page, name: string) =>
  page
    .getByRole('table', { name: 'Cities' })
    .getByRole('row')
    .filter({ has: page.getByRole('link', { name, exact: true }) });

async function fillNewCity(page: Page, name: string, code: string) {
  await page.getByLabel(/City name/).fill(name);
  await page.getByRole('combobox', { name: /State/ }).click();
  await page.getByPlaceholder('Search states').fill(AT_SEA.state);
  await page.getByRole('option', { name: AT_SEA.state }).click();
  await page.getByLabel(/^Code/).fill(code.toLowerCase());
  await page.getByLabel(/latitude/).fill(String(AT_SEA.latitude));
  await page.getByLabel(/longitude/).fill(String(AT_SEA.longitude));
  await page.getByRole('button', { name: 'Create city' }).click();
}

test.describe.serial('cities on dev (KAN-267)', () => {
  let created = '';
  let renamed = '';
  let cityId = '';
  let other: City;
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await (await browser.newContext()).newPage(); // the second editor opens in the same context
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
  });
  test.afterAll(() => page.context().close());

  test('super admin adds a city, edits it and sees it in the list', async () => {
    other = await ensureOtherCity(page);
    const code = await freeCode(page);
    created = `Test City ${code}`;
    renamed = `${created} Nagar`;

    // Create: the code is typed in small letters and saved in capitals.
    await page.goto(CITIES);
    await page.getByRole('link', { name: '+ Add city' }).click();
    await fillNewCity(page, created, code);
    await expect(page.getByText(`${created} added`)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${CITIES}$`));
    await page.getByLabel('Search cities').fill(created);
    const row = cityRow(page, created);
    await expect(row).toContainText(AT_SEA.state);
    await expect(row.getByRole('cell', { name: code, exact: true })).toBeVisible();
    await expect(row).toContainText('Coming soon');
    await expect(row).toContainText('0 open / 0 total');
    await expect(row).toContainText('Not assigned');

    // The same city again: the backend refuses it and the form links to the first one.
    await page.goto(`${CITIES}/new`);
    await fillNewCity(page, created, code);
    await expect(page.getByText('This city is already added.')).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await page.getByRole('link', { name: `Open ${created}` }).click();

    // Edit. A city without a ready store can't go live.
    await expect(page.getByRole('heading', { name: `Edit ${created}` })).toBeVisible();
    cityId = new URL(page.url()).pathname.split('/').at(-2) ?? '';
    await expect(page.getByText('Not ready to go live.')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Live' })).toBeDisabled();
    await page.getByLabel(/City name/).fill(renamed);
    await page.getByLabel(/latitude/).fill('10.6');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Changes saved')).toBeVisible();

    // The list and a fresh load of the form show what the backend saved.
    await page.goto(`${CITIES}?q=${encodeURIComponent(renamed)}`);
    await expect(cityRow(page, renamed)).toBeVisible();
    await page.goto(`${CITIES}/${cityId}/edit`);
    await expect(page.getByLabel(/City name/)).toHaveValue(renamed);
    await expect(page.getByLabel(/latitude/)).toHaveValue('10.6');
  });

  test('a second editor is stopped; the history shows every change', async () => {
    await page.goto(`${CITIES}/${cityId}/edit`);
    await expect(page.getByLabel(/longitude/)).toHaveValue('70');
    const colleague = await page.context().newPage();
    await colleague.goto(`${CITIES}/${cityId}/edit`);
    await colleague.getByLabel(/longitude/).fill('70.1');
    await colleague.getByRole('button', { name: 'Save changes' }).click();
    await expect(colleague.getByText('Changes saved')).toBeVisible();
    await colleague.close();

    await page.getByLabel(/longitude/).fill('70.2');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('This city was updated by someone else.')).toBeVisible();
    page.once('dialog', (dialog) => void dialog.accept()); // Discard changes?
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(page.getByLabel(/longitude/)).toHaveValue('70.1');

    await page.goto(`${CITIES}?q=${encodeURIComponent(renamed)}`);
    await page.getByRole('button', { name: `Actions for ${renamed}` }).click();
    await page.getByRole('menuitem', { name: 'View change history' }).click();
    const log = page.getByRole('table', { name: 'Audit log' });
    await expect(log.getByRole('row').filter({ hasText: 'Updated' })).toHaveCount(2);
    await expect(log.getByRole('row').filter({ hasText: 'Created' })).toHaveCount(1);
  });

  test('the city head picked for the city sees and edits only that city', async ({ browser }) => {
    const { cityHead } = devEnv.roles();

    // Roles and access: untick the cities of earlier runs, tick this one.
    await page.goto(`/dashboard/access/users?q=${encodeURIComponent(cityHead.identifier)}`);
    await page.getByRole('link', { name: 'E2E City Head' }).first().click();
    await page.getByRole('button', { name: 'Roles and access' }).click();
    const panel = page.getByRole('dialog');
    const thisCity = panel.getByRole('checkbox', { name: renamed, exact: true });
    await expect(thisCity).toBeVisible();
    const earlier = panel.getByRole('checkbox', { name: /^Test City/, checked: true });
    while ((await earlier.count()) > 0) await earlier.first().click();
    await thisCity.click();
    await panel.getByRole('button', { name: 'Save access' }).click();
    await expect(page.getByText('Access saved for E2E City Head')).toBeVisible();
    await page.goto(`${CITIES}?q=${encodeURIComponent(renamed)}`);
    await expect(cityRow(page, renamed)).toContainText('E2E City Head');

    const context = await browser.newContext();
    const head = await context.newPage();
    await signIn(head, cityHead.identifier, cityHead.password);
    await head.goto(CITIES);
    await expect(cityRow(head, renamed)).toBeVisible();
    await expect(head.getByRole('table', { name: 'Cities' }).getByRole('row')).toHaveCount(2);
    await expect(head.getByRole('link', { name: '+ Add city' })).toHaveCount(0);
    expect((await head.goto(`${CITIES}/new`))?.status()).toBe(403);
    await head.goto(`${CITIES}/${other.id}/edit`);
    await expect(head.getByRole('heading', { name: 'City not found' })).toBeVisible();

    await head.goto(`${CITIES}/${cityId}/edit`);
    await head.getByLabel(/latitude/).fill('10.7');
    await head.getByRole('button', { name: 'Save changes' }).click();
    await expect(head.getByText('Changes saved')).toBeVisible();
    await context.close();
  });
});
