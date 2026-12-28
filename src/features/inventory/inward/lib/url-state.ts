import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { Range } from '../../shared/lib/days';

export const INWARD_TABS = ['to_receive', 'done'] as const;
export const RECEIPT_RANGES = ['7d', '30d', '90d', 'custom'] as const satisfies Range[];
/** Days one list may cover (backend). */
export const RECEIPT_DAYS = 90;

const { q, page, size } = pagedUrlState;

export const inwardUrlState = {
  q,
  page,
  size,
  tab: parseAsStringLiteral(INWARD_TABS).withDefault('to_receive'),
  range: parseAsStringLiteral(RECEIPT_RANGES).withDefault('30d'),
  from: parseAsString,
  to: parseAsString
};
