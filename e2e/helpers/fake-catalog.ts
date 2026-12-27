import type { Page, Route } from '@playwright/test';
import { reordered } from '../../src/features/catalog-masters/categories/lib/tree';
import {
  attribute,
  brand,
  category,
  categoryList,
  image,
  paged,
  sampleAttributes,
  sampleBrands,
  sampleCategories,
  sampleTaxClasses,
  taxClass,
  taxClassList
} from '../../src/features/catalog-masters/test-utils';

const API = '**/api/backend/admin/v1/catalog';
type Body = Record<string, never>;

const id = (route: Route) => new URL(route.request().url()).pathname.split('/').pop()!;

/** A small catalog behind a faked /admin/v1 that remembers what was saved. Returns the writes. */
export async function fakeCatalog(page: Page) {
  const state = {
    categories: [...sampleCategories],
    brands: [...sampleBrands],
    attributes: [...sampleAttributes],
    taxClasses: [...sampleTaxClasses],
    sent: [] as { method: string; path: string; body: Body }[]
  };
  const body = (route: Route): Body => {
    const request = route.request();
    const sent = (request.postDataJSON() ?? {}) as Body;
    state.sent.push({
      method: request.method(),
      path: new URL(request.url()).pathname.split('/catalog/')[1]!,
      body: sent
    });
    return sent;
  };

  await page.route(`${API}/categories`, (route) => {
    if (route.request().method() === 'POST') {
      const sent = body(route);
      const parent = state.categories.find((one) => one.id === sent.parent_id);
      const added = category({
        ...sent,
        id: 'new-category',
        level: (parent?.level ?? 0) + 1,
        path: [...(parent?.path ?? []), sent.name],
        image: null,
        products: 0,
        sub_categories: 0,
        version: 1
      });
      state.categories.push(added);
      return route.fulfill({ status: 201, json: { data: added } });
    }
    return route.fulfill({ json: categoryList(state.categories) });
  });
  await page.route(`${API}/categories/reorder`, (route) => {
    state.categories = reordered(state.categories, body(route).category_ids);
    return route.fulfill({ json: categoryList(state.categories) });
  });
  await page.route(`${API}/brands?*`, (route) => {
    const search = new URL(route.request().url()).searchParams.get('search') ?? '';
    const found = state.brands.filter(({ name }) =>
      name.toLowerCase().includes(search.toLowerCase())
    );
    return route.fulfill({ json: paged(found) });
  });
  await page.route(`${API}/brands`, (route) => {
    const sent = body(route);
    const added = brand({
      ...sent,
      id: 'new-brand',
      image: sent.image_id ? image({ id: sent.image_id }) : null,
      products: 0
    });
    state.brands.push(added);
    return route.fulfill({ status: 201, json: { data: added } });
  });
  await page.route(`${API}/attributes`, (route) => {
    if (route.request().method() === 'POST') {
      const added = attribute({
        id: 'new-attribute',
        code: 'new-attribute',
        name: body(route).name,
        products: 0
      });
      state.attributes.push(added);
      return route.fulfill({ status: 201, json: { data: added } });
    }
    return route.fulfill({ json: { data: state.attributes } });
  });
  await page.route(`${API}/attributes/*`, (route) =>
    route.fulfill({ json: { data: state.attributes.find((one) => one.id === id(route)) } })
  );
  await page.route(`${API}/tax-classes?*`, (route) =>
    route.fulfill({ json: taxClassList(state.taxClasses) })
  );
  await page.route(`${API}/tax-classes/*`, (route) => {
    const saved = state.taxClasses.find((one) => one.id === id(route)) ?? taxClass();
    if (route.request().method() !== 'PATCH') return route.fulfill({ json: { data: saved } });
    const changed = { ...saved, ...body(route), version: saved.version + 1 };
    state.taxClasses = state.taxClasses.map((one) => (one.id === saved.id ? changed : one));
    return route.fulfill({ json: { data: changed } });
  });
  return state;
}
