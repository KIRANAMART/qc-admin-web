import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { Range } from '../../shared/lib/days';
import type { PurchaseOrderTab } from '../../types';

export const ORDER_TABS = [
  'open',
  'to_approve',
  'late',
  'closed',
  'all'
] as const satisfies PurchaseOrderTab[];
export const ORDER_RANGES = ['7d', '30d', '90d', 'custom'] as const satisfies Range[];
/** Days one list may cover (backend). */
export const ORDER_DAYS = 90;

/** What still has to be done is shown whatever its age; only these two look back in time. */
export const looksBack = (tab: PurchaseOrderTab) => tab === 'closed' || tab === 'all';

const { q, page, size } = pagedUrlState;

export const ordersUrlState = {
  q,
  page,
  size,
  status: parseAsStringLiteral(ORDER_TABS).withDefault('open'),
  supplier: parseAsString,
  range: parseAsStringLiteral(ORDER_RANGES).withDefault('90d'),
  from: parseAsString,
  to: parseAsString
};
