import type { Page } from '@playwright/test';
import { paged } from '../../src/features/catalog-masters/test-utils';
import {
  fileRow,
  historyPage,
  mrpRequest,
  packSize,
  priceChange,
  priceFile,
  priceItem,
  priceList,
  priceRule,
  rulePreview,
  sampleStores,
  storePrice,
  vendorLimit,
  whitefield
} from '../../src/features/pricing/test-utils';
import type { PriceFile, PriceListItem, StorePrice } from '../../src/features/pricing/types';

const ADMIN = '**/api/backend/admin/v1';
const API = `${ADMIN}/pricing`;
const NOT_FOUND = { status: 404, json: { status: 404, code: 'NOT_FOUND', detail: 'Not found.' } };

const biscuit = packSize({ image: null });
const items: PriceListItem[] = [
  priceItem({ pack_size: biscuit }),
  priceItem(
    {
      price_paise: 13_900,
      set_by: 'hand',
      percent_off: 4,
      cost_paise: 14_200,
      below_cost: true,
      changed_by_name: 'Sana Qureshi'
    },
    {
      id: 'p2',
      sku: 'PR-000120-1',
      label: '1 kg',
      mrp_paise: 14_500,
      product: { id: 'pr2', number: 'PR-000120', name: 'Tur Dal', brand: 'Tata Sampann' }
    }
  ),
  priceItem(
    { price_paise: null, set_by: null, by_rule: null, percent_off: null, version: 0 },
    {
      id: 'p3',
      sku: 'PR-000300-1',
      label: '75 g, pack of 4',
      mrp_paise: 21_000,
      product: { id: 'pr3', number: 'PR-000300', name: 'Sandal Soap', brand: 'Mysore Sandal' }
    }
  )
];

/** Prices, rules, history and price files behind a faked /admin/v1. Returns the writes; a test can set `file`. */
export async function fakePricing(page: Page) {
  const state = {
    items: [...items],
    file: priceFile() as PriceFile,
    sent: [] as { path: string; body: Record<string, unknown> }[]
  };
  const saved = (paise: number): StorePrice =>
    storePrice({ price_paise: paise, set_by: 'hand', percent_off: 7, version: 5 });

  await page.route(`${ADMIN}/stores?*`, (route) => route.fulfill({ json: paged(sampleStores) }));
  await page.route(`${API}/prices?*`, (route) => {
    const wanted = new URL(route.request().url()).searchParams.get('status');
    const found = state.items.filter(
      (one) =>
        !wanted ||
        (wanted === 'no_price' && one.price_paise === null) ||
        (wanted === 'hand' && one.set_by === 'hand') ||
        (wanted === 'below_cost' && one.below_cost)
    );
    const counts = { all: 3, no_price: 1, hand: 1, below_cost: 1 };
    return route.fulfill({ json: priceList(found, counts) });
  });
  await page.route(`${API}/prices/*`, (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    if (route.request().method() === 'PUT') {
      const body = route.request().postDataJSON() as { price_paise: number };
      state.sent.push({ path: `prices/${id}`, body });
      const price = saved(body.price_paise);
      state.items = state.items.map((one) =>
        one.pack_size.id === id ? { ...one, ...price } : one
      );
      return route.fulfill({ json: { data: { pack_size: biscuit, stores: [price] } } });
    }
    const item = state.items.find((one) => one.pack_size.id === id);
    if (!item) return route.fulfill(NOT_FOUND);
    const { pack_size, ...here } = item;
    const stores = [here, storePrice({ version: 2 }, whitefield)];
    return route.fulfill({ json: { data: { pack_size, stores } } });
  });
  await page.route(`${API}/prices/download-size*`, (route) =>
    route.fulfill({ json: { data: { rows: 4128, max_rows: 50_000 } } })
  );
  await page.route(`${API}/mrp-requests?*`, (route) =>
    route.fulfill({
      json: paged([
        mrpRequest({
          photo_url: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E'
        })
      ])
    })
  );
  await page.route(`${API}/rules`, (route) => {
    if (route.request().method() === 'POST') {
      state.sent.push({ path: 'rules', body: route.request().postDataJSON() });
      return route.fulfill({ status: 201, json: { data: priceRule({ id: 'r9' }) } });
    }
    const all = priceRule({
      id: 'r2',
      applies_to: 'all',
      target_id: null,
      target_name: null,
      scope_type: 'all',
      scope_id: null,
      scope_name: null,
      method: 'off_mrp',
      percent: 5,
      prices: 3816
    });
    return route.fulfill({ json: { data: [priceRule(), all] } });
  });
  await page.route(`${API}/rules/preview`, (route) =>
    route.fulfill({ json: { data: rulePreview() } })
  );
  await page.route(`${API}/vendor-limits`, (route) =>
    route.fulfill({
      json: {
        data: [
          vendorLimit(),
          vendorLimit({
            id: 'l1',
            category_id: 'milk',
            category_name: 'Milk',
            max_discount_percent: 20
          })
        ]
      }
    })
  );
  await page.route(`${API}/history?*`, (route) =>
    route.fulfill({
      json: historyPage(
        [
          priceChange({ note: 'Same price as the shop next door' }),
          priceChange({
            id: 'c2',
            source: 'rule',
            rule_id: 'r1',
            rule_name: 'Milk, Bengaluru',
            old_price_paise: null,
            new_price_paise: 3300,
            changed_by_name: null
          })
        ],
        { lowest_30_days_paise: 3200 }
      )
    })
  );

  await page.route(`${API}/price-files?*`, (route) => route.fulfill({ json: paged([state.file]) }));
  await page.route(`${API}/price-files/*`, (route) =>
    route.fulfill(
      /(PF-000018|f18)$/.test(route.request().url()) ? { json: { data: state.file } } : NOT_FOUND
    )
  );
  await page.route(`${API}/price-files/*/rows?*`, (route) => {
    const show = new URL(route.request().url()).searchParams.get('show');
    return route.fulfill({
      json: paged(
        show === 'problems'
          ? [
              fileRow({
                status: 'left_out',
                problem_column: 'selling_price',
                written: '92.00',
                problem: 'More than the MRP of ₹88.00'
              })
            ]
          : [fileRow()]
      )
    });
  });
  await page.route(`${API}/price-files/*/start`, (route) => {
    state.sent.push({ path: 'start', body: route.request().postDataJSON() });
    const now = new Date().toISOString();
    const running: PriceFile = { ...state.file, status: 'running', started_at: now };
    // Done when the page asks again.
    state.file = {
      ...running,
      status: 'done',
      finished_at: now,
      counts: { ...state.file.counts!, saved: 431 }
    };
    return route.fulfill({ json: { data: running } });
  });
  // Our own upload route; the real one needs a backend and a storage.
  await page.route('**/api/pricing/price-files', (route) => {
    state.sent.push({ path: 'upload', body: {} });
    return route.fulfill({
      json: { data: priceFile({ status: 'checking', counts: null, checked_at: null }) }
    });
  });
  return state;
}
