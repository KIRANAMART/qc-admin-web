import type { Page } from '@playwright/test';
import { paged } from '../../src/features/catalog-masters/test-utils';
import {
  coupon,
  couponPage,
  delhi40,
  diwali25,
  newYear100,
  noUsage,
  rain20,
  sampleChanges,
  sampleUses,
  sorry75,
  usageNumbers,
  usageReport,
  usesPage
} from '../../src/features/pricing/coupons/test-utils';
import { changes } from '../../src/features/pricing/settings/test-utils';
import { sampleStores } from '../../src/features/pricing/test-utils';
import type { Coupon } from '../../src/features/pricing/types';

const ADMIN = '**/api/backend/admin/v1';

type Body = Record<string, unknown>;

/** Coupons behind a faked /admin/v1 that remembers what was saved. */
export async function fakeCoupons(page: Page) {
  const state = {
    coupons: [coupon(), sorry75, newYear100, delhi40, rain20, diwali25],
    sent: [] as { method: string; path: string; body: Body | null }[]
  };
  const change = (id: string, next: Partial<Coupon>) => {
    state.coupons = state.coupons.map((one) =>
      one.id === id ? { ...one, ...next, version: one.version + 1 } : one
    );
    return state.coupons.find((one) => one.id === id)!;
  };
  /** Body of the request as the coupon the backend would keep. */
  const kept = ({ place_ids: ids, ...values }: Body): Partial<Coupon> => ({
    ...values,
    places: [
      ...new Map(
        sampleStores.map(({ city }) => [
          city.id,
          { ...city, code: city.name.slice(0, 3).toUpperCase() }
        ])
      ).values()
    ].filter(({ id }) => ((ids ?? []) as string[]).includes(id))
  });

  await page.route(`${ADMIN}/stores?*`, (route) => route.fulfill({ json: paged(sampleStores) }));
  await page.route(new RegExp('/admin/v1/pricing/coupons([/?]|$)'), (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.split('/pricing/coupons')[1]!.slice(1);
    const [id = '', action = ''] = path.split('/');
    const one = state.coupons.find((known) => known.id === id);
    const method = request.method();
    if (method !== 'GET') {
      state.sent.push({ method, path, body: request.postDataJSON() });
    }
    const answer = (data: unknown, status = 200) => route.fulfill({ status, json: { data } });

    if (method === 'POST' && id === '') {
      const added = coupon({
        ...kept(request.postDataJSON()),
        id: 'c-new',
        used_count: 0,
        offer_locked: false,
        discount_given_paise: 0,
        version: 1
      });
      state.coupons = [added, ...state.coupons];
      return answer(added, 201);
    }
    if (id === '') {
      const words = (url.searchParams.get('search') ?? '').toLowerCase();
      const found = state.coupons.filter(({ code }) => code.toLowerCase().includes(words));
      return route.fulfill({ json: couponPage(found, url.searchParams.get('status') ?? 'all') });
    }
    if (id === 'report') return route.fulfill({ json: usageReport() });
    if (!one) return route.fulfill({ status: 404, json: { code: 'NOT_FOUND' } });
    if (action === 'history') return route.fulfill({ json: changes(sampleChanges()) });
    if (action === 'uses') {
      const used = one.id === 'c-save50';
      return route.fulfill({
        json: used
          ? usesPage(sampleUses(), usageNumbers({ orders: 1, given_back: 1 }))
          : usesPage([], noUsage)
      });
    }
    if (action === 'switch-off') return answer(change(id, { status: 'switched_off' }));
    if (action === 'switch-on') return answer(change(id, { status: 'live' }));
    if (method === 'PATCH') return answer(change(id, kept(request.postDataJSON())));
    if (method === 'DELETE') {
      state.coupons = state.coupons.filter((known) => known.id !== id);
      return route.fulfill({ status: 204 });
    }
    return answer(one);
  });
  return state;
}
