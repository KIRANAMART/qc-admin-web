import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { PriceListStatus } from '../../types';

export const PRICE_SORTS = ['name', 'changed'] as const;
export type PriceSort = (typeof PRICE_SORTS)[number];

export const PRICE_PAGE_SIZES = [20, 50, 100];

export const STATUSES = ['no_price', 'hand', 'below_cost'] as const satisfies PriceListStatus[];

const { q, page, size } = pagedUrlState;

/** The store, the tab, the filters and the open panel are in the URL, so all of it can be shared. */
export const priceUrlState = {
  q,
  page,
  size,
  /** Code of the store, e.g. BLR-01. Empty = the last one on this device. */
  store: parseAsString,
  status: parseAsStringLiteral(STATUSES),
  category: parseAsString,
  brand: parseAsString,
  /** Only set by "Show its prices" of a rule; shown as a chip. */
  rule: parseAsString,
  sort: parseAsStringLiteral(PRICE_SORTS).withDefault('name'),
  /** Id of the pack size whose price is being set. */
  set: parseAsString
};
