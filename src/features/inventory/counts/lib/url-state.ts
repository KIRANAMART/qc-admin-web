import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import { COUNT_STATUSES } from './count-text';

const { q, page, size } = pagedUrlState;

export const countListUrlState = {
  page,
  size,
  status: parseAsStringLiteral(COUNT_STATUSES),
  /** `?start=1` opens the start of a new count. */
  start: parseAsString
};

/** Rows on one page of a count. */
export const LINES_PER_PAGE = 50;

export const countingUrlState = {
  q,
  page,
  /** Only what nobody has counted yet. */
  show: parseAsStringLiteral(['left'] as const)
};

export const reviewUrlState = {
  page,
  show: parseAsStringLiteral(['as_expected'] as const)
};
