// Coupons of the coupon test (KAN-451). They only work in the test stores, so no real customer can use one.
import { expect, type Page } from '@playwright/test';
import { call } from './admin';
import type { TestStore } from './test-area-stores';

const PATH = '/pricing/coupons';
/** Every code starts with it. */
const PREFIX = 'E2E';
/** The backend takes a note with the change, for the history. */
const END = { note: 'End of the test' };

export interface TestCoupon {
  id: string;
  code: string;
  status: string;
  places: { id: string }[];
  used_count: number;
  version: number;
}

async function api<T>(page: Page, method: string, path: string, body?: unknown): Promise<T> {
  const answer = await call(page, method, path, body);
  expect(answer.status, `${method} ${path}: ${JSON.stringify(answer.body)}`).toBeLessThan(300);
  return answer.body?.data as T;
}

/** "E2E" + 8 letters of this moment + the name: at most 15. */
export const codeFor = (run: number, name: string) =>
  `${PREFIX}${run.toString(36).toUpperCase()}${name}`;

export async function findCoupon(page: Page, code: string): Promise<TestCoupon> {
  const found = await api<TestCoupon[]>(page, 'GET', `${PATH}?status=all&search=${code}`);
  return found.find((coupon) => coupon.code === code)!;
}

/** 50 rupees off from 199, for one store, from today for a day. */
export const addCoupon = (page: Page, store: TestStore, fields: Record<string, unknown>) =>
  api<TestCoupon>(page, 'POST', PATH, {
    type: 'flat',
    amount_paise: 5000,
    min_order_paise: 19900,
    starts_at: new Date().toISOString(),
    ends_at: new Date(Date.now() + 24 * 3600_000).toISOString(),
    total_limit: null,
    per_customer_limit: null,
    scope_type: 'store',
    place_ids: [store.id],
    // Only for people who know the code.
    is_listed: false,
    ...fields
  });

export const switchOff = (page: Page, { id }: TestCoupon) =>
  api<TestCoupon>(page, 'POST', `${PATH}/${id}/switch-off`, END);

/** Deletes what nobody used and switches the others off: a used coupon can never be deleted. Also of a broken run. */
export async function removeCoupons(page: Page, store: TestStore) {
  const all = await api<TestCoupon[]>(
    page,
    'GET',
    `${PATH}?status=all&per_page=100&search=${PREFIX}`
  );
  const ours = all.filter(
    ({ code, places }) => code.startsWith(PREFIX) && places.every(({ id }) => id === store.id)
  );
  for (const coupon of ours.filter(({ places }) => places.length === 1)) {
    if (coupon.used_count === 0) {
      // Refused when its only order was cancelled: then it only goes off.
      const { status } = await call(page, 'DELETE', `${PATH}/${coupon.id}`);
      if (status === 204) continue;
    }
    if (!['switched_off', 'ended'].includes(coupon.status)) await switchOff(page, coupon);
  }
}
