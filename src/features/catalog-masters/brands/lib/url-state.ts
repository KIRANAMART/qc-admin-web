import { parseAsStringLiteral } from 'nuqs';
import { CATALOG_STATUSES } from '../../shared/lib/format';
import { pagedUrlState } from '../../shared/lib/paging';

export const BRAND_SORTS = ['name', 'products', 'updated_at'] as const;
export type BrandSort = (typeof BRAND_SORTS)[number];

export const REGISTERED = ['yes', 'no'] as const;
export type Registered = (typeof REGISTERED)[number];

/** Search, filters, sort and page are in the URL, so a list can be shared. */
export const brandUrlState = {
  ...pagedUrlState,
  status: parseAsStringLiteral(CATALOG_STATUSES),
  registered: parseAsStringLiteral(REGISTERED),
  sort: parseAsStringLiteral(BRAND_SORTS).withDefault('name')
};
