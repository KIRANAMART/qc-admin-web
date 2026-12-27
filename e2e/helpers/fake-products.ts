import type { Page, Route } from '@playwright/test';
import {
  imageDetail,
  mediaImage,
  mediaPage,
  sampleImages
} from '../../src/features/media/test-utils';
import type { MediaImage } from '../../src/features/media/types';
import {
  formAttributes,
  formCategories,
  listItem,
  product,
  sampleProducts
} from '../../src/features/products/test-utils';
import type { Product, ProductBody } from '../../src/features/products/types';
import { categoryList, paged } from '../../src/features/catalog-masters/test-utils';

const API = '**/api/backend/admin/v1/catalog';

/** A plain square as shop picture, so the screens don't need a storage. */
const drawing = (color: string, text: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480"><rect width="480" height="480" fill="white"/><rect x="140" y="70" width="200" height="340" rx="18" fill="${color}"/><text x="240" y="260" font-family="sans-serif" font-size="44" fill="white" text-anchor="middle">${text}</text></svg>`
  )}`;
const COLORS: Record<string, string> = { front: '#1f6f43', carton: '#1d4f91', butter: '#b7791f' };
const withPicture = (one: MediaImage): MediaImage => {
  if (one.status !== 'ready') return one;
  const url = drawing(COLORS[one.id] ?? '#5b6b63', one.id.slice(0, 6));
  return { ...one, sizes: { thumb: url, card: url, full: url } };
};

/**
 * Products and the media library behind a faked /admin/v1, on top of fakeCatalog. It remembers what
 * was saved. Returns the writes.
 */
export async function fakeProducts(page: Page) {
  const state = {
    products: [product()],
    images: sampleImages.map(withPicture),
    sent: [] as { method: string; path: string; body: Record<string, unknown> }[]
  };
  const pictureOf = (id: string) => state.images.find((one) => one.id === id) ?? mediaImage({ id });
  const withImages = (one: Product): Product => ({
    ...one,
    images: one.images.map((use) => ({ ...use, image: pictureOf(use.image.id) }))
  });
  state.products = state.products.map(withImages);

  const lastPart = (route: Route) => new URL(route.request().url()).pathname.split('/').pop()!;
  const body = <T>(route: Route): T => {
    const request = route.request();
    const sent = (request.postDataJSON() ?? {}) as Record<string, unknown>;
    const path = new URL(request.url()).pathname.split('/catalog/')[1]!;
    state.sent.push({ method: request.method(), path, body: sent });
    return sent as T;
  };
  const save = (old: Product | null, sent: ProductBody): Product => {
    const base = old ?? product({ id: 'p-new', number: 'PR-000900', version: 0 });
    const category = formCategories.find(({ id }) => id === sent.category_id)!;
    return {
      ...base,
      name: sent.name,
      description: sent.description ?? null,
      status: sent.status,
      sold_as: sent.sold_as,
      brand: sent.brand_id ? { id: sent.brand_id, name: 'Amul' } : null,
      unbranded: sent.unbranded ?? false,
      category: { ...base.category, id: category.id, path: category.path },
      pack_sizes: (sent.pack_sizes ?? []).map((row, index) => ({
        id: row.id ?? `ps-${index}`,
        label: `${row.size} ${row.unit}`,
        size: row.size,
        unit: row.unit,
        mrp_paise: row.mrp_paise,
        sku: row.sku ?? `${base.number}-${index + 1}`,
        barcode: row.barcode ?? null,
        status: row.status,
        attributes: []
      })),
      images: (sent.images ?? []).map(({ image_id: id }) => ({
        image: pictureOf(id),
        pack_size_id: null
      })),
      version: base.version + 1
    };
  };

  // Later routes win, so these also replace the smaller ones of fakeCatalog.
  await page.route(`${API}/categories`, (route) =>
    route.fulfill({ json: categoryList(formCategories) })
  );
  await page.route(`${API}/attributes`, (route) =>
    route.fulfill({ json: { data: formAttributes } })
  );
  await page.route(`${API}/products?*`, (route) => {
    const { searchParams } = new URL(route.request().url());
    const status = searchParams.get('status');
    const search = (searchParams.get('search') ?? '').toLowerCase();
    const all = sampleProducts.map((one) =>
      one.id === 'p-milk' ? listItem({ image: pictureOf('front') }) : one
    );
    const found = all.filter(
      (one) => one.name.toLowerCase().includes(search) && (!status || one.status === status)
    );
    return route.fulfill({ json: paged(found) });
  });
  await page.route(`${API}/products`, (route) => {
    const added = save(null, body<ProductBody>(route));
    state.products.push(added);
    return route.fulfill({ status: 201, json: { data: added } });
  });
  await page.route(`${API}/products/*`, (route) => {
    const id = lastPart(route);
    const saved = state.products.find((one) => one.id === id || one.number === id);
    if (!saved) {
      return route.fulfill({ status: 404, json: { status: 404, code: 'NOT_FOUND' } });
    }
    if (route.request().method() !== 'PATCH') return route.fulfill({ json: { data: saved } });
    const changed = save(saved, body<ProductBody>(route));
    state.products = state.products.map((one) => (one.id === saved.id ? changed : one));
    return route.fulfill({ json: { data: changed } });
  });
  await page.route(`${API}/products/*/hide`, (route) => {
    body(route);
    const hidden = {
      ...state.products[0]!,
      status: 'hidden' as const,
      hidden_because: 'hidden' as const
    };
    state.products[0] = hidden;
    return route.fulfill({ json: { data: hidden } });
  });

  await page.route(`${API}/media?*`, (route) => route.fulfill({ json: mediaPage(state.images) }));
  await page.route(`${API}/media/*`, (route) => {
    const one = pictureOf(lastPart(route));
    if (route.request().method() === 'PATCH') {
      const changed = { ...one, alt_text: String(body<{ alt_text: string }>(route).alt_text) };
      state.images = state.images.map((image) => (image.id === one.id ? changed : image));
    }
    const detail = { ...imageDetail(), ...pictureOf(one.id) };
    if (one.uses === 0) detail.used_by = [];
    return route.fulfill({
      json: { data: { ...detail, original_url: one.sizes?.full ?? drawing('#5b6b63', 'photo') } }
    });
  });
  await page.route(`${API}/media/*/crop`, (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-2)!;
    const { crop } = body<{ crop: MediaImage['crop'] }>(route);
    const changed = { ...pictureOf(id), crop, version: 3 };
    state.images = state.images.map((image) => (image.id === id ? changed : image));
    return route.fulfill({ json: { data: changed } });
  });
  // Our own upload route; the real one needs a backend and a storage.
  await page.route('**/api/catalog/images', (route) => {
    const added = withPicture(
      mediaImage({
        id: `up-${state.images.length}`,
        file_name: 'new-photo.png',
        alt_text: null,
        width: 1600,
        height: 900,
        uses: 0
      })
    );
    state.images.unshift(added);
    return route.fulfill({
      status: 201,
      json: { data: added, meta: { already_in_library: false } }
    });
  });
  return state;
}
