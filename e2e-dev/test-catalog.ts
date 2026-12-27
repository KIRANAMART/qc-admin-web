// Test records of the catalog masters (KAN-380). Everything a run makes is called "Test ... <letters>" and is
// deleted at its end; the next run deletes what a broken one left behind.
import { expect, type Page } from '@playwright/test';
import { call } from './admin';
import { CUSTOMER_API_URL } from './dev-env';

export interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  level: number;
}
interface Row {
  id: string;
  name: string;
}
interface ShopCategory {
  name: string;
  slug: string;
  children: ShopCategory[];
}

/** Four letters: web addresses of deleted categories stay taken, so every run needs new ones. */
export const runLetters = () =>
  Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join(
    ''
  );

const isTestRecord = ({ name }: Row) =>
  /^Test (Category|Shelf|Brand|Attribute|Tax|Product) [A-Z]{4}\b/.test(name);

async function read<T>(page: Page, path: string): Promise<T> {
  const { status, body } = await call(page, 'GET', `/catalog${path}`);
  expect(status, path).toBe(200);
  return body.data as T;
}

/** The whole tree as staff see it, in display order. */
export const categories = (page: Page) => read<Category[]>(page, '/categories');

/** Deletes the test records through the API: products first, then what they use, sub-categories before their parents. */
export async function deleteTestRecords(page: Page) {
  const found = async (path: string) =>
    (await read<Row[]>(page, `/${path}?search=Test&per_page=100`)).filter(isTestRecord);
  const remove = async (path: string, rows: Row[]) => {
    for (const { id, name } of rows) {
      const { status } = await call(page, 'DELETE', `/catalog/${path}/${id}`);
      expect([200, 204], `delete ${name}`).toContain(status);
    }
  };
  await remove('products', await found('products'));
  await remove('attributes', (await read<Row[]>(page, '/attributes')).filter(isTestRecord));
  await remove('brands', await found('brands'));
  await remove('tax-classes', await found('tax-classes'));
  const tree = (await categories(page)).filter(isTestRecord);
  await remove(
    'categories',
    tree.toSorted((a, b) => b.level - a.level)
  );
}

/** The category tree customers get, without login. */
export async function shopCategories(): Promise<ShopCategory[]> {
  const res = await fetch(`${CUSTOMER_API_URL}/catalog/categories`);
  expect(res.status, 'customer category tree').toBe(200);
  return ((await res.json()) as { data: ShopCategory[] }).data;
}
