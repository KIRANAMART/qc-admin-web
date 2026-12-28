import type { Page } from '@playwright/test';
import { paged } from '../../src/features/catalog-masters/test-utils';
import {
  adjustment,
  adjustmentDetail,
  adjustmentPage,
  countLines,
  countPage,
  countSize,
  lowStockPage,
  movement,
  movementPage,
  reviewCount,
  reviewLines,
  sampleStock,
  stockBatch,
  stockCount,
  stockDetail,
  stockPage,
  waitingAdjustment
} from '../../src/features/inventory/test-utils';
import type { StockCount, StockItem } from '../../src/features/inventory/types';
import { sampleStores } from '../../src/features/pricing/test-utils';

const ADMIN = '**/api/backend/admin/v1';
const API = `${ADMIN}/inventory`;
const NOT_FOUND = { status: 404, json: { status: 404, code: 'NOT_FOUND', detail: 'Not found.' } };

/** Stock, adjustments, movements, counts and low stock behind a faked /admin/v1. Returns the writes. */
export async function fakeInventory(page: Page) {
  const state = {
    items: [...sampleStock] as StockItem[],
    count: stockCount() as StockCount,
    lines: countLines(),
    sent: [] as { method: string; path: string; body: Record<string, unknown> }[]
  };
  const lastPart = (url: string) => new URL(url).pathname.split('/').at(-1);

  page.on('request', (request) => {
    const [, path] = request.url().split('/admin/v1/inventory/');
    if (path && request.method() !== 'GET') {
      state.sent.push({ method: request.method(), path, body: request.postDataJSON() ?? {} });
    }
  });
  await page.route(`${ADMIN}/stores?*`, (route) => route.fulfill({ json: paged(sampleStores) }));

  await page.route(`${API}/stock?*`, (route) => {
    const query = new URL(route.request().url()).searchParams;
    const wanted = query.get('status');
    const search = (query.get('search') ?? '').toLowerCase();
    return route.fulfill({
      json: stockPage(
        state.items.filter(
          ({ status, pack_size: size }) =>
            (!wanted || wanted === 'no_level' || status === wanted) &&
            size!.product.name.toLowerCase().includes(search)
        ),
        { all: 3 }
      )
    });
  });
  await page.route(`${API}/stock/*`, (route) => {
    const item = state.items.find(({ id }) => id === lastPart(route.request().url()));
    return route.fulfill(item ? { json: { data: stockDetail({ stock_item: item }) } } : NOT_FOUND);
  });
  await page.route(`${API}/stock/*/batches`, (route) =>
    route.fulfill({
      json: {
        data: [
          stockBatch(),
          stockBatch({ id: 'b2', batch_number: 'B2412-02', pieces: 37, expires_on: '2027-03-10' })
        ]
      }
    })
  );
  await page.route(`${API}/stock/*/reserved`, (route) =>
    route.fulfill({
      json: {
        data: [
          {
            kind: 'order',
            id: 'o1',
            number: 'KM-104233',
            pieces: 4,
            since: '2026-12-28T04:00:00+00:00'
          }
        ]
      }
    })
  );

  await page.route(new RegExp('/admin/v1/inventory/adjustments(\\?|$)'), (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: adjustmentPage() });
    const { quantity } = route.request().postDataJSON() as { quantity: number };
    // What the list shows after it is loaded again.
    state.items = state.items.map((one) =>
      one.id === 'i1'
        ? { ...one, on_hand: one.on_hand - quantity, available: one.available - quantity }
        : one
    );
    const saved = adjustment({ quantity: -quantity, stock_item: state.items[0] });
    return route.fulfill({ status: 201, json: { data: saved } });
  });
  await page.route(`${API}/adjustments/*`, (route) =>
    route.fulfill({ json: { data: adjustmentDetail(waitingAdjustment) } })
  );

  await page.route(`${API}/movements?*`, (route) => route.fulfill({ json: movementPage() }));
  await page.route(`${API}/movements/*`, (route) => route.fulfill({ json: { data: movement() } }));
  await page.route(`${API}/low-stock?*`, (route) => route.fulfill({ json: lowStockPage() }));

  await page.route(`${API}/counts?*`, (route) => route.fulfill({ json: countPage() }));
  await page.route(`${API}/counts/size?*`, (route) =>
    route.fulfill({ json: { data: countSize() } })
  );
  await page.route(`${API}/counts/SC-*`, (route) => route.fulfill({ json: { data: state.count } }));
  await page.route(`${API}/counts/c1/lines?*`, (route) => {
    const query = new URL(route.request().url()).searchParams;
    const search = (query.get('search') ?? '').toLowerCase();
    const show = query.get('show');
    return route.fulfill({
      json: paged(
        state.lines.filter(
          ({ counted, difference, pack_size: size }) =>
            (show !== 'left' || counted === null) &&
            (show !== 'differences' || difference !== 0) &&
            (show !== 'as_expected' || difference === 0) &&
            (size!.product.name.toLowerCase().includes(search) || size!.barcode === search)
        )
      )
    });
  });
  await page.route(`${API}/counts/c1/lines/*`, (route) => {
    const id = lastPart(route.request().url());
    const { counted } = route.request().postDataJSON() as { counted: number | null };
    state.lines = state.lines.map((line) => (line.id === id ? { ...line, counted } : line));
    const done = state.lines.filter((line) => line.counted !== null).length;
    state.count = { ...state.count, counted: done };
    return route.fulfill({ json: { data: state.lines.find((line) => line.id === id) } });
  });
  await page.route(`${API}/counts/c1/finish`, (route) => {
    state.count = reviewCount();
    state.lines = reviewLines();
    return route.fulfill({ json: { data: state.count } });
  });
  await page.route(`${API}/counts/c1/approve`, (route) => {
    state.count = reviewCount({ status: 'finished', decided_by_name: 'Ravi Kumar' });
    return route.fulfill({ json: { data: state.count } });
  });
  return state;
}
