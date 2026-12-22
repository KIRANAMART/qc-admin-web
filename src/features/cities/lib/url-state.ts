import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { CITY_STATUSES } from './format';

export const CITY_SORTS = ['name', 'status', 'updated_at'] as const;
export type CitySort = (typeof CITY_SORTS)[number];

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZES = [10, 20, 50];

/** Search, filter, sort and page are in the URL, so a list can be shared. Defaults are left out. */
export const cityUrlState = {
  q: parseAsString.withDefault(''),
  status: parseAsStringLiteral(CITY_STATUSES),
  sort: parseAsStringLiteral(CITY_SORTS).withDefault('name'),
  dir: parseAsStringLiteral(['asc', 'desc'] as const).withDefault('asc'),
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
};
