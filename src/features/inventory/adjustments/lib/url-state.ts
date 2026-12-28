import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { Range } from '../../shared/lib/days';
import { REASONS } from './reasons';

export const ADJUSTMENT_RANGES = ['7d', '30d', '90d', 'custom'] as const satisfies Range[];
/** Days one list may cover (backend). */
export const ADJUSTMENT_DAYS = 90;

const { q, page, size } = pagedUrlState;

export const adjustmentUrlState = {
  q,
  page,
  size,
  status: parseAsStringLiteral(['waiting'] as const),
  reason: parseAsStringLiteral(REASONS),
  range: parseAsStringLiteral(ADJUSTMENT_RANGES).withDefault('30d'),
  from: parseAsString,
  to: parseAsString,
  /** Id or number (AD-000214) of the open one. */
  id: parseAsString,
  /** A new one; the same as on the stock page. */
  adjust: parseAsString
};
