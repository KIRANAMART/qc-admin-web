import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from 'nuqs';
import type { Range } from '../../shared/lib/days';
import { MOVEMENT_TYPES } from './movement-text';

/** Days one list may cover (backend): a whole year only for one product. */
export const LEDGER_DAYS = 90;
export const PRODUCT_DAYS = 366;

export const LEDGER_RANGES = ['7d', '30d', '90d', 'custom'] as const satisfies Range[];
export const PRODUCT_RANGES = ['7d', '30d', '90d', '365d', 'custom'] as const satisfies Range[];

export const ledgerUrlState = {
  q: parseAsString.withDefault(''),
  /** Id of a stock item: only its movements. */
  product: parseAsString,
  type: parseAsArrayOf(parseAsStringLiteral(MOVEMENT_TYPES)).withDefault([]),
  /** Empty = 30 days for one product, else 7. */
  range: parseAsStringLiteral(PRODUCT_RANGES),
  from: parseAsString,
  to: parseAsString,
  /** Id of a staff member. */
  by: parseAsString,
  cursor: parseAsString,
  /** The open movement. */
  id: parseAsString
};

/** A year is too long once all products are shown again. */
export function rangeOf(range: (typeof PRODUCT_RANGES)[number] | null, oneProduct: boolean): Range {
  if (oneProduct) return range ?? '30d';
  return range === null ? '7d' : range === '365d' ? '90d' : range;
}
