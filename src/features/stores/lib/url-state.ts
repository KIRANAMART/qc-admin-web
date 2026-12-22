import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { STORE_STATUSES, STORE_TYPES } from './format';

export const STORE_SORTS = ['name', 'city', 'status'] as const;
export type StoreSort = (typeof STORE_SORTS)[number];

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZES = [10, 20, 50];

/** Everything the list shows is in the URL; the Cities page links here with ?city=<id>. */
export const storeUrlState = {
  q: parseAsString.withDefault(''),
  city: parseAsString,
  type: parseAsStringLiteral(STORE_TYPES),
  status: parseAsStringLiteral(STORE_STATUSES),
  sort: parseAsStringLiteral(STORE_SORTS).withDefault('name'),
  dir: parseAsStringLiteral(['asc', 'desc'] as const).withDefault('asc'),
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
};
