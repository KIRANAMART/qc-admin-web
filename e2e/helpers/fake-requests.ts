import type { Page } from '@playwright/test';
import { paged } from '../../src/features/catalog-masters/test-utils';
import {
  exportJob,
  fileJob,
  importJob,
  importProducts,
  sampleFiles
} from '../../src/features/catalog-import/test-utils';
import type { ExportBody, FileJob, ImportJob } from '../../src/features/catalog-import/types';
import {
  productRequest,
  requestMatch,
  requestPage,
  sampleRequests
} from '../../src/features/catalog-approvals/test-utils';
import type { ProductRequest } from '../../src/features/catalog-approvals/types';
import { product } from '../../src/features/products/test-utils';

const API = '**/api/backend/admin/v1/catalog';
const NOT_FOUND = { status: 404, json: { status: 404, code: 'NOT_FOUND', detail: 'Not found.' } };

/** A drawn pack as the vendor's photo, so the screens don't need a storage. */
const photo = (color: string, text: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480"><rect width="480" height="480" fill="#eef2ef"/><rect x="130" y="60" width="220" height="360" rx="14" fill="${color}"/><text x="240" y="255" font-family="sans-serif" font-size="40" fill="white" text-anchor="middle">${text}</text></svg>`
  )}`;
const PHOTOS = [photo('#1d4f91', 'front'), photo('#5b6b63', 'back')];
const withPhotos = (request: ProductRequest): ProductRequest => ({
  ...request,
  photos: request.photos.map((one, index) => ({ ...one, url: PHOTOS[index]! }))
});

/** Every answer is there except the tax class: a vendor doesn't know it. */
const chips = productRequest({
  id: 'r-chips',
  number: 'NP-000215',
  name: 'Nilgiri Banana Chips',
  brand: null,
  brand_name: 'Nilgiri Kitchen',
  match: 'none',
  matches: [],
  sizes: [{ ...productRequest().sizes[1]!, id: 's-chips', size: 150, unit: 'g', label: '150 g' }],
  attributes: product().attributes.map((one) => ({ ...one, value: String(one.value) })),
  vendor: { ...productRequest().vendor, id: 'v-hill', name: 'Hill Snacks', number: 'VN-000021' }
});
const butter = productRequest({
  id: 'r-butter',
  number: 'NP-000216',
  name: 'Amul Butter 100 g',
  match: 'same_barcode',
  matches: [requestMatch({ match: 'same_barcode' })]
});

/**
 * Product requests, imports and exports behind a faked /admin/v1, on top of fakeCatalog and
 * fakeProducts. It remembers decisions. Returns the writes; `imports.current` can be set by a test.
 */
export async function fakeRequests(page: Page) {
  const state = {
    requests: [productRequest(), chips, butter].map(withPhotos),
    files: [...sampleFiles] as FileJob[],
    imports: { current: importJob() as ImportJob },
    sent: [] as { path: string; body: Record<string, unknown> }[]
  };
  const list = () =>
    sampleRequests.map((one, index) => {
      const { status, decision } = state.requests[index]!;
      return { ...one, status, decision, photo_url: PHOTOS[0]! };
    });

  await page.route(`${API}/product-requests?*`, (route) => {
    const search = new URL(route.request().url()).searchParams;
    const wanted = search.get('status');
    const match = search.get('match');
    const found = list().filter(
      (one) => (!wanted || one.status === wanted) && (!match || one.match === match)
    );
    if (search.get('direction') === 'desc') found.reverse();
    return route.fulfill({ json: requestPage(found, list()) });
  });
  await page.route(`${API}/product-requests/*`, (route) => {
    const id = route.request().url().split('/').pop();
    const one = state.requests.find((request) => request.id === id || request.number === id);
    return route.fulfill(one ? { json: { data: one } } : NOT_FOUND);
  });
  await page.route(`${API}/product-requests/*/*`, (route) => {
    const [id, action] = new URL(route.request().url()).pathname.split('/').slice(-2);
    const body = route.request().postDataJSON() as Record<string, unknown>;
    state.sent.push({ path: `${id}/${action}`, body });
    const index = state.requests.findIndex((request) => request.id === id);
    const decided: ProductRequest = {
      ...state.requests[index]!,
      ...(action === 'reject'
        ? {
            status: 'rejected',
            reject_reason: body.reason as ProductRequest['reject_reason'],
            message: body.message as string | null
          }
        : {
            status: 'approved',
            decision: action === 'merge' ? 'added_to_existing' : 'new_product',
            product: { id: 'p-milk', number: 'PR-000482', name: 'Amul Toned Milk' }
          }),
      matches: [],
      decided_by: 'Ravi Kumar',
      decided_at: '2026-12-27T06:00:00+00:00'
    };
    state.requests[index] = decided;
    return route.fulfill({ json: { data: decided } });
  });

  await page.route(`${API}/file-jobs?*`, (route) => route.fulfill({ json: paged(state.files) }));
  await page.route(`${API}/exports/count*`, (route) =>
    route.fulfill({ json: { data: { products: 88, rows: 171, max_rows: 50_000 } } })
  );
  await page.route(`${API}/exports`, (route) => {
    const body = route.request().postDataJSON() as ExportBody;
    state.sent.push({ path: 'exports', body: { ...body } });
    const added = exportJob({ id: 'f-32', number: 'EX-000032', status: 'running', products: null });
    state.files.unshift(added);
    return route.fulfill({ status: 201, json: { data: added } });
  });
  // Our own upload route; the real one needs a backend and a storage.
  await page.route('**/api/catalog/imports', (route) => {
    state.sent.push({ path: 'upload', body: {} });
    state.files.unshift(fileJob({ id: 'f-31', status: 'checking' }));
    return route.fulfill({ json: { data: importJob({ status: 'checking', checked_at: null }) } });
  });
  await page.route(`${API}/imports/*`, (route) =>
    route.fulfill(
      /IM-000031$|f-31$/.test(route.request().url())
        ? { json: { data: state.imports.current } }
        : NOT_FOUND
    )
  );
  await page.route(`${API}/imports/*/products?*`, (route) => {
    const show = new URL(route.request().url()).searchParams.get('show');
    return route.fulfill({ json: paged(importProducts[show as keyof typeof importProducts]) });
  });
  await page.route(`${API}/imports/template`, (route) =>
    route.fulfill({ contentType: 'text/csv', body: 'name,category,size,unit\n' })
  );
  await page.route(`${API}/imports/*/error-file`, (route) =>
    route.fulfill({
      json: {
        data: {
          // Served by the browser itself, so nothing leaves the machine.
          url: 'data:text/csv,line%2Cproblem%0A14%2CThis%20brand%20does%20not%20exist.',
          file_name: 'winter-products-errors.csv',
          expires_at: ''
        }
      }
    })
  );
  await page.route(`${API}/imports/*/start`, (route) => {
    state.sent.push({ path: 'start', body: {} });
    const { current } = state.imports;
    const now = '2026-12-27T06:00:00+00:00';
    // Done when the page asks again.
    state.imports.current = {
      ...current,
      status: 'done',
      started_at: now,
      finished_at: now,
      counts: { ...current.counts, saved: 65 }
    };
    return route.fulfill({ json: { data: { ...current, status: 'running', started_at: now } } });
  });
  return state;
}
