// The product and the brand of the price test (KAN-449), made once and used again. Between runs the product is hidden,
// so customers never see it. The 500 rows of the price file are draft products of test-catalog.ts, deleted at the end.
import { expect, type Page } from '@playwright/test';
import { call } from './admin';
import { categories } from './test-catalog';
import { drawPhoto, readyPhoto } from './test-photos';

export const PRICE_BRAND = 'Price Test Brand';
export const PRICE_PRODUCT = 'Price Test Basmati';
const PHOTO = 'price-test-photo.jpg';
/** Not a real HSN code: chapter 99 has no goods. */
const TAX = { name: 'Price Test Tax', hsn_code: '99990449', gst_rate: 5, note: null };
const PACK = { unit: 'kg', status: 'active', attributes: [] };
/** The stock (KAN-84) of the test store has to know these SKUs. */
const SIZES = [
  { size: 1, mrp_paise: 10000, sku: 'E2E-PRICE-BASMATI-1KG', ...PACK },
  { size: 5, mrp_paise: 45000, sku: 'E2E-PRICE-BASMATI-5KG', ...PACK }
];

interface Row {
  id: string;
  name: string;
}
interface Product extends Row {
  number: string;
  status: string;
  version: number;
}
export interface PackSize {
  id: string;
  sku: string;
}

async function api<T>(page: Page, method: string, path: string, body?: unknown): Promise<T> {
  const answer = await call(page, method, path, body);
  expect(answer.status, `${method} ${path}: ${JSON.stringify(answer.body)}`).toBeLessThan(300);
  return answer.body?.data as T;
}

/** The record with this name, made when it is not there yet. */
async function once<T extends Row>(page: Page, path: string, body: { name: string }): Promise<T> {
  const query = `${path}?search=${encodeURIComponent(body.name)}`;
  const found = (await api<T[]>(page, 'GET', query)).find(({ name }) => name === body.name);
  return found ?? api<T>(page, 'POST', path, body);
}

export const priceBrand = (page: Page) =>
  once<Row>(page, '/catalog/brands', {
    name: PRICE_BRAND,
    status: 'active',
    price_rule: 'up_to_mrp',
    registered: false
  } as { name: string });

const findProduct = async (page: Page) =>
  (
    await api<Product[]>(
      page,
      'GET',
      `/catalog/products?search=${encodeURIComponent(PRICE_PRODUCT)}`
    )
  ).find(({ name }) => name === PRICE_PRODUCT);

const turn = (page: Page, { id, version }: Product, action: 'activate' | 'hide') =>
  api<Product>(page, 'POST', `/catalog/products/${id}/${action}`, { version });

/** In the shop, with its two pack sizes: 1 kg (MRP 100 rupees) and 5 kg (MRP 450 rupees). */
export async function putOnSale(page: Page) {
  const brand = await priceBrand(page);
  const saved = await findProduct(page);
  const product = saved ?? (await create(page, brand.id));
  if (product.status !== 'active') await turn(page, product, 'activate');
  const { pack_sizes: sizes } = await api<{ pack_sizes: PackSize[] }>(
    page,
    'GET',
    `/catalog/products/${product.id}`
  );
  const ofSku = (sku: string) => sizes.find((size) => size.sku === sku)!;
  return { number: product.number, small: ofSku(SIZES[0]!.sku), big: ofSku(SIZES[1]!.sku) };
}

/** Only when it is another one: a price of the same amount is still a change in the history. */
export async function setStorePrice(page: Page, sizeId: string, storeId: string, paise: number) {
  const path = `/pricing/prices/${sizeId}`;
  const { stores } = await api<{
    stores: { store: { id: string }; price_paise: number | null; version: number }[];
  }>(page, 'GET', path);
  const price = stores.find(({ store }) => store.id === storeId)!;
  if (price.price_paise === paise) return;
  await api(page, 'PUT', path, {
    store_id: storeId,
    price_paise: paise,
    confirm_unusual: true,
    version: price.version
  });
}

export async function takeOffSale(page: Page) {
  // Read again: the version of the start may be old by now.
  const product = await findProduct(page);
  if (product?.status === 'active') await turn(page, product, 'hide');
}

async function riceShelf(page: Page) {
  const shelf = (await categories(page)).find(({ slug }) => slug === 'basmati-rice');
  if (!shelf)
    throw new Error('No category basmati-rice. Run "php artisan catalog:seed-categories".');
  return shelf;
}

async function create(page: Page, brandId: string): Promise<Product> {
  const shelf = await riceShelf(page);
  const tax = await once<Row>(page, '/catalog/tax-classes', TAX);
  return api<Product>(page, 'POST', '/catalog/products', {
    name: PRICE_PRODUCT,
    brand_id: brandId,
    category_id: shelf.id,
    tax_class_id: tax.id,
    sold_as: 'packed',
    status: 'active',
    label: {
      role: 'manufacturer',
      maker: 'Test Mill, 1 Test Road, Bengaluru 560001',
      care: 'care@example.test',
      fssai: '10012345678901',
      ingredients: 'Only for tests.'
    },
    pack_sizes: SIZES,
    attributes: await answers(page),
    images: [{ image_id: await photo(page), alt_text: 'Test product, front of the pack' }]
  });
}

async function answers(page: Page) {
  const attributes = await api<
    { id: string; code: string; values: { id: string; code: string | null }[] }[]
  >(page, 'GET', '/catalog/attributes?per_page=100');
  const wanted = {
    food_type: 'veg',
    storage: 'room_temperature',
    shelf_life: 90,
    country_of_origin: 'in'
  };
  return Object.entries(wanted).map(([code, choice]) => {
    const { id, values } = attributes.find((one) => one.code === code)!;
    const value =
      typeof choice === 'number' ? choice : values.find((one) => one.code === choice)!.id;
    return { attribute_id: id, value };
  });
}

async function photo(page: Page): Promise<string> {
  const found = await api<{ id: string; file_name: string }[]>(
    page,
    'GET',
    `/catalog/media?search=${PHOTO}`
  );
  if (!found.some(({ file_name: name }) => name === PHOTO)) {
    const { buffer } = await drawPhoto(page, PHOTO, { width: 1200, height: 1200, color: 'peru' });
    const upload = await api<{ id: string; url: string; headers: Record<string, string> }>(
      page,
      'POST',
      '/catalog/media/uploads',
      {
        file_name: PHOTO,
        content_type: 'image/jpeg',
        size_bytes: buffer.length,
        used_for: 'product'
      }
    );
    const sent = await fetch(upload.url, {
      method: 'PUT',
      headers: upload.headers,
      body: new Uint8Array(buffer)
    });
    expect(sent.status, 'photo upload').toBeLessThan(300);
    await api(page, 'POST', `/catalog/media/uploads/${upload.id}/complete`);
  }
  return (await readyPhoto(page, PHOTO)).id;
}

/** Draft products with 20 pack sizes each: enough SKUs for a price file of `count` rows. MRP 100 rupees each. */
export async function draftSkus(page: Page, run: string, count: number): Promise<string[]> {
  const brand = await priceBrand(page);
  const shelf = await riceShelf(page);
  const skus = Array.from({ length: count }, (_, i) => `TEST-PRICE-${run}-${i + 1}`);
  for (let i = 0; i < count; i += 20) {
    await api(page, 'POST', '/catalog/products', {
      name: `Test Product ${run} ${i / 20 + 1}`,
      brand_id: brand.id,
      category_id: shelf.id,
      sold_as: 'packed',
      status: 'draft',
      pack_sizes: skus.slice(i, i + 20).map((sku, n) => ({
        size: 100 + n,
        unit: 'g',
        mrp_paise: 10000,
        sku,
        status: 'active',
        attributes: []
      }))
    });
  }
  return skus;
}
