import { parseAsNumberLiteral, parseAsString, parseAsStringLiteral } from 'nuqs';
import { pagedUrlState } from '@/features/catalog-masters/shared/lib/paging';
import type { BatchTab } from '../../types';

export const BATCH_TABS = ['soon', 'take_off', 'no_date', 'all'] as const satisfies BatchTab[];
export const DAY_CHOICES = [3, 7, 15, 30, 60] as const;

const { q, page, size } = pagedUrlState;

/** The tab, the filters and the open panel, one of these at a time. */
export const batchesUrlState = {
  q,
  page,
  size,
  status: parseAsStringLiteral(BATCH_TABS).withDefault('soon'),
  days: parseAsNumberLiteral(DAY_CHOICES).withDefault(7),
  /** Id of the batch that is taken off the shelf. */
  adjust: parseAsString,
  /** Id of the batch that is corrected. */
  batch: parseAsString,
  /** Id of the stock item whose batches are shown in the order of picking. */
  product: parseAsString
};

export const NO_PANEL = { adjust: null, batch: null, product: null };
