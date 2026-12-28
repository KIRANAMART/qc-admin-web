import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { StockFilter } from '../../types';

export const STOCK_SORTS = ['name', 'available', 'changed'] as const;
export type StockSort = (typeof STOCK_SORTS)[number];

export const STOCK_PAGE_SIZES = [20, 50, 100];

/** `?adjust=new` asks for the product first. */
export const SEARCH_FIRST = 'new';

const STATUSES = ['low', 'out'] as const satisfies StockFilter[];
export type StockTab = (typeof STATUSES)[number];

const { q, page, size } = pagedUrlState;

/** The tab, the filters and the open panel; the store is in `?store=` (use-store-of-page). */
export const stockUrlState = {
  q,
  page,
  size,
  status: parseAsStringLiteral(STATUSES),
  category: parseAsString,
  brand: parseAsString,
  sort: parseAsStringLiteral(STOCK_SORTS).withDefault('name'),
  /** Id of the stock item in the open panel, one of these at a time. */
  adjust: parseAsString,
  level: parseAsString,
  reserved: parseAsString
};

export const NO_PANEL = { adjust: null, level: null, reserved: null };
