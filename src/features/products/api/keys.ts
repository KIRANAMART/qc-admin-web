import type { ProductStatus } from '../types';
import type { ProductSort } from '../lib/url-state';

export interface ProductListParams {
  search: string;
  categoryId: string | null;
  /** Id, or "none" for products without a brand. */
  brandId: string | null;
  status: ProductStatus | null;
  taxClassId: string | null;
  /** Only the products one import saved. */
  importId?: string | null;
  sort: ProductSort;
  direction: 'asc' | 'desc';
  page: number;
  perPage: number;
}

export const productKeys = {
  all: ['catalog', 'products'] as const,
  list: (params: ProductListParams) => ['catalog', 'products', 'list', params] as const,
  detail: (id: string) => ['catalog', 'products', 'detail', id] as const,
  /** Apart from the others: a form must not be loaded again behind the person who types. */
  form: (id: string) => ['catalog', 'product-form', id] as const
};
