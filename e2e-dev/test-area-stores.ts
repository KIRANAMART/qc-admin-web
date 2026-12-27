// Two stores 6 km apart for the service area test (KAN-269), made once and used again by every run.
import { expect, type Page } from '@playwright/test';
import { call } from './admin';
import { placeFrom, type Point } from './geo';

/** At sea, about 100 km from every island and test city. Live only while the test runs. */
const CITY = {
  name: 'Test City Areas',
  code: 'ZZW',
  state: 'Lakshadweep',
  latitude: 9.4,
  longitude: 71.4,
  expected_launch_on: null
};
export const MAIN = { name: 'Area Test Main', ...placeFrom(CITY, 0, 0) };
export const NEIGHBOUR = { name: 'Area Test East', ...placeFrom(CITY, 6, 0) };
const ALL_DAY = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  mode: 'all_day',
  opens_at: null,
  closes_at: null
}));

export interface TestStore extends Point {
  id: string;
  code: string;
  name: string;
  status: 'setup' | 'open' | 'closed';
}
export interface SavedArea {
  mode: 'radius' | 'shape';
  radius_km: number | null;
  points: Point[];
  version: number;
}

/** Prepares data; the test itself uses the screens. */
async function api<T>(page: Page, method: string, path: string, body?: unknown): Promise<T> {
  const answer = await call(page, method, path, body);
  expect(answer.status, `${method} ${path}: ${JSON.stringify(answer.body)}`).toBeLessThan(300);
  return answer.body.data as T;
}

export const areaOf = async (page: Page, store: TestStore) =>
  (await api<{ area: SavedArea | null }>(page, 'GET', `/stores/${store.id}/service-area`)).area;

export async function saveRadius(page: Page, store: TestStore, km: number) {
  const version = (await areaOf(page, store))?.version ?? null;
  await api(page, 'PUT', `/stores/${store.id}/service-area`, {
    mode: 'radius',
    radius_km: km,
    version
  });
}

const findCity = async (page: Page) =>
  (
    await api<(typeof CITY & { id: string; version: number })[]>(
      page,
      'GET',
      `/stores/cities?per_page=100&search=${CITY.code}`
    )
  ).find((city) => city.code === CITY.code);

/** "Live" needs an open store with an area and timings. */
async function setCityStatus(page: Page, status: 'live' | 'coming_soon') {
  const city = await findCity(page);
  if (!city) return;
  const { id, version } = city;
  await api(page, 'PATCH', `/stores/cities/${id}`, { ...CITY, status, version });
}

async function ensureStore(
  page: Page,
  cityId: string,
  store: Point & { name: string }
): Promise<TestStore> {
  const query = `/stores?per_page=100&city_id=${cityId}`;
  const found = (await api<TestStore[]>(page, 'GET', query)).find(
    ({ name }) => name === store.name
  );
  const id =
    found?.id ??
    (
      await api<TestStore>(page, 'POST', '/stores', {
        ...store,
        city_id: cityId,
        type: 'company',
        franchise_partner: null,
        building_street: 'Test jetty 3',
        area: 'Test Area',
        pincode: '682555',
        landmark: null,
        contact_name: 'E2E Contact',
        contact_phone: '9800000269',
        contact_email: null
      })
    ).id;
  return api<TestStore>(page, 'GET', `/stores/${id}`);
}

/** Also ends what a broken run left behind. */
async function resetTimings(page: Page, { id }: TestStore) {
  const path = `/stores/${id}/timings`;
  const { hours, closures } = await api<{
    hours: { version: number } | null;
    closures: { id: string }[];
  }>(page, 'GET', path);
  for (const closure of closures)
    await call(page, 'DELETE', `/stores/${id}/closures/${closure.id}`);
  await api(page, 'PUT', path, { days: ALL_DAY, version: hours?.version ?? null });
}

/** Both stores open day and night: the main one delivers 0.5 km far, its neighbour 3 km. */
export async function openTestStores(page: Page) {
  const city =
    (await findCity(page)) ?? (await api<{ id: string }>(page, 'POST', '/stores/cities', CITY));
  const main = await ensureStore(page, city.id, MAIN);
  const neighbour = await ensureStore(page, city.id, NEIGHBOUR);
  // The main one first: its old area may reach into the new one of the neighbour.
  await saveRadius(page, main, 0.5);
  await saveRadius(page, neighbour, 3);
  for (const store of [main, neighbour]) {
    await resetTimings(page, store);
    if (store.status !== 'open') await api(page, 'POST', `/stores/${store.id}/open`);
  }
  await setCityStatus(page, 'live');
  return { main, neighbour };
}

/** No customer may get a test store, also after a run that broke: the city goes first. */
export async function closeTestStores(page: Page, stores: TestStore[]) {
  await setCityStatus(page, 'coming_soon');
  for (const { id } of stores) {
    await call(page, 'POST', `/stores/${id}/close`, { reason: 'other', note: 'End of the test' });
  }
}
