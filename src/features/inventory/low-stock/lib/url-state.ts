import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { LowStockStatus } from '../../types';

const { q, page, size } = pagedUrlState;

export const LOW_STOCK_TABS = ['out', 'low', 'enough_ordered'] as const satisfies LowStockStatus[];

/** The store is in `?store=`; there `all` means all stores of the person. */
export const lowStockUrlState = {
  q,
  page,
  size,
  status: parseAsStringLiteral(LOW_STOCK_TABS),
  category: parseAsString,
  brand: parseAsString,
  /** Id of the stock item whose level is open. */
  level: parseAsString,
  /** `?levels=1`: the products without a level. */
  levels: parseAsString
};
