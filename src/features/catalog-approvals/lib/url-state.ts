import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import type { CatalogMatch, RequestStatus } from '../types';

export const REQUEST_TABS = ['to_review', 'approved', 'rejected', 'all'] as const;
export type RequestTab = (typeof REQUEST_TABS)[number];

export const TAB_LABELS: Record<RequestTab, string> = {
  to_review: 'To review',
  approved: 'Approved',
  rejected: 'Rejected',
  all: 'All'
};

/** Tab -> status of the backend; "All" also has the ones a vendor took back. */
export const TAB_STATUS: Record<RequestTab, RequestStatus | null> = {
  to_review: 'waiting',
  approved: 'approved',
  rejected: 'rejected',
  all: null
};

export const MATCH_FILTERS = ['barcode', 'similar', 'none'] as const;
export type MatchFilter = (typeof MATCH_FILTERS)[number];
export const FILTER_MATCH: Record<MatchFilter, CatalogMatch> = {
  barcode: 'same_barcode',
  similar: 'similar',
  none: 'none'
};

/** Open work: oldest first. Everything else: newest first. Same as the backend's default. */
export const defaultDirection = (tab: RequestTab) => (tab === 'to_review' ? 'asc' : 'desc');

/** Everything the queue shows is in the URL. It opens on the work that waits for a decision. */
export const requestUrlState = {
  status: parseAsStringLiteral(REQUEST_TABS).withDefault('to_review'),
  q: parseAsString.withDefault(''),
  category: parseAsString,
  match: parseAsStringLiteral(MATCH_FILTERS),
  /** Empty = the default of the tab. */
  dir: parseAsStringLiteral(['asc', 'desc'] as const),
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
};
