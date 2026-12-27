import { expect, test, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';

// KAN-265 (STR-F3): service area editor and store timings, against a faked /admin/v1.
const API = '**/api/backend/admin/v1/stores/s1';
const CITY_HEAD = 'city_head@kiranamart.local';
const STORE_MANAGER = 'store_manager@kiranamart.local';
/** Tuesday 18:40 in India. */
const NOW = new Date('2026-12-22T18:40:00+05:30');

const head = { id: 's1', code: 'BLR-01', name: 'Indiranagar', status: 'open' };
const pin = { latitude: 12.9719, longitude: 77.6412 };
const store = {
  ...head,
  ...pin,
  city: { id: 'blr', name: 'Bengaluru', status: 'live' },
  type: 'company',
  franchise_partner: null,
  building_street: '22, 100 Feet Road',
  area: 'Indiranagar',
  pincode: '560038',
  landmark: null,
  contact_name: 'Rahul Nair',
  contact_phone: '+919800000001',
  contact_email: null,
  contact_masked: false,
  setup: { service_area: true, timings: true },
  can_open: false,
  last_open_in_live_city: false,
  recent_status_changes: [],
  created_by: 'Ravi Kumar',
  version: 3,
  created_at: '2026-11-02T10:00:00Z',
  updated_at: '2026-12-17T04:45:00Z'
};

/** Kilometres east and north of the store. */
const corner = (east: number, north: number) => ({
  latitude: pin.latitude + north / 111.195,
  longitude: pin.longitude + east / (111.195 * Math.cos((pin.latitude * Math.PI) / 180))
});
/** A store in the east that already serves everything from 3 km on. */
const koramangala = {
  store_id: 's2',
  code: 'BLR-02',
  name: 'Koramangala',
  status: 'open',
  ...corner(5, 0),
  points: [corner(3, -3), corner(8, -3), corner(8, 3), corner(3, 3)]
};
const circle = (km: number) =>
  Array.from({ length: 64 }, (_, i) =>
    corner(km * Math.sin((i * Math.PI) / 32), km * Math.cos((i * Math.PI) / 32))
  );

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname === '/dashboard/overview');
}

interface SentArea {
  mode: 'radius' | 'shape';
  radius_km?: number;
  points?: { latitude: number; longitude: number }[];
  version: number | null;
}

async function fakeArea(page: Page) {
  const sent: SentArea[] = [];
  const saved = (body: Omit<SentArea, 'version'>, version: number) => ({
    mode: body.mode,
    radius_km: body.radius_km ?? null,
    points: body.points ?? circle(body.radius_km!),
    area_km2: 12.6,
    store_moved: false,
    version,
    updated_by: 'Ravi Kumar',
    updated_at: '2026-12-22T13:00:00Z'
  });
  let area = saved({ mode: 'radius', radius_km: 2 }, 1);
  await page.route(API, (route) => route.fulfill({ json: { data: store } }));
  await page.route(`${API}/service-area`, (route) => {
    if (route.request().method() === 'PUT') {
      const body = route.request().postDataJSON() as SentArea;
      sent.push(body);
      area = saved(body, sent.length + 1);
    }
    return route.fulfill({
      json: { data: { store: { ...head, ...pin }, area, neighbours: [koramangala] } }
    });
  });
  return sent;
}

test('service area: an overlap blocks Save, Trim to fit cuts it off, a drawn shape is saved (STR-W3.1)', async ({
  page
}) => {
  const sent = await fakeArea(page);
  await login(page, CITY_HEAD);
  await page.goto('/dashboard/stores/s1/area');
  const radius = page.getByLabel('Radius in km');
  const save = page.getByRole('button', { name: 'Save area' });
  await expect(radius).toHaveValue('2.0');

  // Drag the edge of the circle twice as far: into the area of Koramangala.
  const map = page.getByTestId('area-map');
  const store0 = await map.boundingBox();
  const middle = { x: store0!.x + store0!.width / 2, y: store0!.y + store0!.height / 2 };
  const handle = (await page.getByRole('slider', { name: 'Radius on the map' }).boundingBox())!;
  const edge = handle.x + handle.width / 2 - middle.x;
  await page.mouse.move(middle.x + edge, middle.y);
  await page.mouse.down();
  await page.mouse.move(middle.x + edge * 1.3, middle.y);
  await page.mouse.move(middle.x + edge * 2, middle.y, { steps: 5 });
  await page.mouse.up();
  await expect(radius).toHaveValue(/^4(\.0)?$/);
  const alert = page.getByRole('alert').filter({ hasText: 'Overlaps Koramangala (BLR-02)' });
  await expect(alert).toBeVisible();
  await expect(save).toBeDisabled();

  await page.getByRole('button', { name: 'Trim to fit' }).click();
  await expect(alert).toHaveCount(0);
  await save.click();
  await expect(page.getByText('Service area saved')).toBeVisible();
  expect(sent[0]).toMatchObject({ mode: 'shape', version: 1 });
  // Nothing of it lies east of the border at 3 km.
  const border = corner(3, 0).longitude + 0.00001;
  expect(sent[0]!.points!.every(({ longitude }) => longitude <= border)).toBe(true);

  // Draw a new one: crossed lines first, then a good one.
  const tap = (x: number, y: number) => page.mouse.click(middle.x + x, middle.y + y);
  await page.getByRole('button', { name: 'Clear' }).click();
  await tap(-90, -90);
  await tap(60, -90);
  await tap(-90, 90);
  await tap(60, 90);
  await tap(-90, -90);
  await expect(page.getByText('The lines cross each other.')).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByRole('button', { name: 'Clear' }).click();
  await tap(-90, -90);
  await tap(60, -90);
  await tap(60, 90);
  await tap(-90, 90);
  await page.getByRole('button', { name: 'Close the shape' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^Point \d of 4$/ })).toHaveCount(4);
  await save.click();
  // Smaller than the saved area of an open store: asks first.
  await page.getByRole('button', { name: 'Save smaller area' }).click();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]!.points).toHaveLength(4);
});

test('store manager sets hours and a closure, but has no service area tab (STR-W3.2)', async ({
  page
}) => {
  const day = (weekday: number) => ({
    weekday,
    mode: 'hours',
    opens_at: '06:00',
    closes_at: '23:00'
  });
  const sent: { hours?: { days: { closes_at: string }[]; version: number }; closure?: object } = {};
  let hours = { days: [1, 2, 3, 4, 5, 6, 7].map(day), version: 1 };
  const closures: object[] = [];
  const timings = () => ({
    store: head,
    hours: { ...hours, updated_by: 'Ravi Kumar', updated_at: '2026-12-22T13:00:00Z' },
    closures,
    now: {
      within_hours: true,
      taking_orders: true,
      closes_at: '2026-12-22T17:30:00Z',
      opens_at: null,
      closure_name: null
    }
  });
  await page.clock.setFixedTime(NOW);
  await page.route(API, (route) => route.fulfill({ json: { data: store } }));
  await page.route(`${API}/timings`, (route) => {
    if (route.request().method() === 'PUT') {
      sent.hours = route.request().postDataJSON();
      hours = { days: sent.hours!.days as typeof hours.days, version: 2 };
    }
    return route.fulfill({ json: { data: timings() } });
  });
  await page.route(`${API}/closures`, (route) => {
    sent.closure = route.request().postDataJSON();
    const closure = { id: 'c1', version: 1, ...sent.closure };
    closures.push(closure);
    return route.fulfill({ status: 201, json: { data: closure } });
  });

  await login(page, STORE_MANAGER);
  await page.goto('/dashboard/stores/s1/timings');
  await expect(page.getByText('Taking orders.')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Monday open' })).toBeChecked();
  await expect(page.getByRole('link', { name: 'Service area' })).toHaveCount(0);

  await page.getByLabel('Monday opens').selectOption('22:00');
  await page.getByLabel('Monday closes').selectOption('07:00');
  await page.getByRole('button', { name: 'Save hours' }).click();
  await expect(page.getByText(/Closing time must be after opening time/)).toBeVisible();
  await expect(page.getByLabel('Monday opens')).toBeFocused();
  await page.getByLabel('Monday opens').selectOption('07:00');
  await page.getByLabel('Monday closes').selectOption('22:00');
  await page.getByRole('button', { name: 'Copy Monday to all days' }).click();
  await page.getByRole('button', { name: 'Save hours' }).click();
  await expect(page.getByText('Hours saved')).toBeVisible();
  expect(sent.hours).toMatchObject({ version: 1 });
  expect(sent.hours!.days.map((d) => d.closes_at)).toEqual(Array(7).fill('22:00'));

  await page.getByRole('button', { name: 'Add closure' }).click();
  await page.getByLabel(/^Name/).fill('Christmas');
  await page.getByLabel(/^First day/).click();
  await page.getByRole('button', { name: /December 25/ }).click();
  await page
    .getByRole('dialog', { name: 'Add closure' })
    .getByRole('button', { name: 'Add closure' })
    .click();
  await expect(page.getByText('Christmas added')).toBeVisible();
  expect(sent.closure).toEqual({
    name: 'Christmas',
    starts_on: '2026-12-25',
    ends_on: '2026-12-25'
  });

  const response = await page.goto('/dashboard/stores/s1/area');
  expect(response!.status()).toBe(403);
});
