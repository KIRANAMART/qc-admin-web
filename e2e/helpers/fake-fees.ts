import type { Page } from '@playwright/test';
import { paged } from '../../src/features/catalog-masters/test-utils';
import {
  changes,
  codChange,
  defaultRate,
  feeChange,
  rateChange,
  sampleCod,
  samplePlaces,
  sampleRates,
  vendorRate
} from '../../src/features/pricing/settings/test-utils';
import type { DeliveryFees, ExtraCharges } from '../../src/features/pricing/types';
import { vendorPage, vendorRow } from '../../src/features/vendors/test-utils';

const ADMIN = '**/api/backend/admin/v1';
const API = `${ADMIN}/pricing`;

type Body = Record<string, unknown> & { version: number };

/** Fees, cash on delivery and commission behind a faked /admin/v1 that remembers what was saved. */
export async function fakeFees(page: Page) {
  const state = {
    places: samplePlaces(),
    cod: sampleCod(),
    rates: sampleRates(),
    rate: defaultRate(),
    sent: [] as { path: string; body: Body }[]
  };
  const write = (path: string, body: Body) => {
    state.sent.push({ path, body });
    return body;
  };

  await page.route(`${API}/fees/places`, (route) =>
    route.fulfill({ json: { data: state.places } })
  );
  await page.route(`${API}/fees/history?*`, (route) =>
    route.fulfill({
      json: changes([
        feeChange(),
        feeChange({ id: 'f2', scope_type: 'all', place_name: null, action: 'added', note: null })
      ])
    })
  );
  for (const kind of ['delivery', 'charges'] as const) {
    await page.route(`${API}/fees/${kind}`, (route) => {
      const {
        scope_type: type,
        scope_id: id,
        version,
        note,
        ...fees
      } = write(`fees/${kind}`, route.request().postDataJSON());
      const i = state.places.findIndex((one) => one.scope_id === id);
      const saved = { own: true, version: version + 1, from_scope_type: type };
      const place = state.places[i]!;
      state.places[i] =
        kind === 'delivery'
          ? {
              ...place,
              delivery: { ...place.delivery, ...saved, fees: fees as DeliveryFees } as never
            }
          : {
              ...place,
              charges: {
                ...place.charges,
                ...saved,
                fees: fees as unknown as ExtraCharges
              } as never
            };
      return route.fulfill({ json: { data: { ...state.places[i], note } } });
    });
  }

  await page.route(`${API}/cod`, (route) => route.fulfill({ json: { data: state.cod } }));
  await page.route(`${API}/cod/history*`, (route) =>
    route.fulfill({ json: changes([codChange()]) })
  );
  await page.route(`${API}/cod/cities/*`, (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    const {
      enabled,
      max_order_paise: max,
      version
    } = write(`cod/${id}`, route.request().postDataJSON());
    state.cod = state.cod.map((one) =>
      one.city_id === id
        ? {
            ...one,
            own: true,
            enabled: enabled as boolean,
            max_order_paise: max as number,
            version: version + 1
          }
        : one
    );
    return route.fulfill({ json: { data: state.cod.find((one) => one.city_id === id) } });
  });

  await page.route(`${API}/commission`, (route) => route.fulfill({ json: { data: state.rate } }));
  await page.route(`${API}/commission/default`, (route) => {
    const { percent, version } = write('commission/default', route.request().postDataJSON());
    state.rate = { ...state.rate, percent: percent as number, version: version + 1 };
    return route.fulfill({ json: { data: state.rate } });
  });
  await page.route(`${API}/commission/history*`, (route) =>
    route.fulfill({ json: changes([rateChange()]) })
  );
  await page.route(`${API}/commission/vendor-rates?*`, (route) =>
    route.fulfill({ json: paged(state.rates) })
  );
  await page.route(`${API}/commission/vendor-rates/*`, (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop()!;
    const known = state.rates.find((one) => one.vendor_id === id);
    const vendor =
      known ??
      vendorRate({
        vendor_id: 'v42',
        vendor_number: 'VN-000042',
        vendor_name: 'Daily Needs Corner',
        own: false,
        percent: state.rate.percent,
        version: 0
      });
    if (route.request().method() === 'GET') return route.fulfill({ json: { data: vendor } });
    const { percent, version } = write(`commission/${id}`, route.request().postDataJSON());
    const saved = { ...vendor, own: true, percent: percent as number, version: version + 1 };
    state.rates = [saved, ...state.rates.filter((one) => one !== known)];
    return route.fulfill({ json: { data: saved } });
  });
  await page.route(`${ADMIN}/partners/vendors?*`, (route) =>
    route.fulfill({
      json: vendorPage([
        vendorRow({ id: 'v42', number: 'VN-000042', shop_name: 'Daily Needs Corner' })
      ])
    })
  );
  return state;
}
