import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import { DELIVERY_MODES, REVIEW_STATUSES } from './labels';

export const STATUS_TABS = [...REVIEW_STATUSES, 'all'] as const;
export type StatusTab = (typeof STATUS_TABS)[number];

export const TAB_LABELS: Record<StatusTab, string> = {
  submitted: 'To review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Rejected',
  all: 'All'
};

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZES = [10, 20, 50];

/** Open work: oldest first. Everything else: newest first. Same as the backend's default. */
export const defaultDirection = (tab: StatusTab) =>
  tab === 'submitted' || tab === 'changes_requested' ? 'asc' : 'desc';

/** Everything the list shows is in the URL. The page opens on the work that waits for a decision. */
export const applicationUrlState = {
  status: parseAsStringLiteral(STATUS_TABS).withDefault('submitted'),
  q: parseAsString.withDefault(''),
  city: parseAsString,
  mode: parseAsStringLiteral(DELIVERY_MODES),
  /** Empty = the default of the tab. */
  dir: parseAsStringLiteral(['asc', 'desc'] as const),
  page: parseAsInteger.withDefault(1),
  size: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE)
};
