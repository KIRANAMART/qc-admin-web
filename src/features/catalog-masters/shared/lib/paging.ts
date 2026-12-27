import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZES = [10, 20, 50];

/** URL state every paged list has. Defaults are left out of the URL. */
export const pagedUrlState = {
  q: parseAsString.withDefault(''),
  dir: parseAsStringLiteral(['asc', 'desc'] as const).withDefault('asc'),
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
};
