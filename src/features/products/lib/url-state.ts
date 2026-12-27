import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import { PRODUCT_STATUSES } from './format';

export const PRODUCT_SORTS = ['name', 'updated_at'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const PRODUCT_PAGE_SIZES = [20, 50, 100];

/** The value of ?brand= for products without a brand. */
export const NO_BRAND = 'none';

/** Search, filters, sort and page are in the URL, so a list can be shared (CAT-W2.1). */
export const productUrlState = {
  ...pagedUrlState,
  category: parseAsString,
  brand: parseAsString,
  status: parseAsStringLiteral(PRODUCT_STATUSES),
  /** Only set by a link of the tax classes screen; shown as a chip. */
  tax_class: parseAsString,
  /** Only set by "Show imported products"; shown as a chip too. */
  import: parseAsString,
  sort: parseAsStringLiteral(PRODUCT_SORTS).withDefault('name')
};
