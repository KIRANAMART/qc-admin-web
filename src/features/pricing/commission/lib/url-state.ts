import { parseAsBoolean, parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';

export const NEW = 'new';

export const commissionUrlState = {
  q: parseAsString.withDefault(''),
  city: parseAsString,
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE),
  /** The panel of the default rate. */
  edit: parseAsStringLiteral(['default'] as const),
  /** The panel of one vendor: "new" or the id of the vendor. */
  rate: parseAsString,
  history: parseAsBoolean.withDefault(false)
};
