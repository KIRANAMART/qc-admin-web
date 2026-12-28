import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs';
import type { CouponTab } from '../../types';

const TABS = ['live', 'starts_later', 'finished', 'all'] as const satisfies CouponTab[];

export const couponsUrlState = {
  status: parseAsStringLiteral(TABS).withDefault('live'),
  q: parseAsString.withDefault(''),
  /** "city:<id>" or "store:<id>" */
  where: parseAsString,
  page: parseAsInteger.withDefault(1),
  /** The coupon whose changes are open. */
  history: parseAsString
};

export const REPORT_RANGES = ['today', '7d', '30d', 'month', 'custom'] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

export const REPORT_RANGE_LABELS: Record<ReportRange, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  month: 'This month',
  custom: 'Own dates'
};

export const reportUrlState = {
  range: parseAsStringLiteral(REPORT_RANGES).withDefault('30d'),
  from: parseAsString,
  to: parseAsString,
  where: parseAsString,
  /** One coupon: its orders instead of the list. */
  coupon: parseAsString,
  use: parseAsStringLiteral(['all', 'counted', 'back'] as const).withDefault('all'),
  page: parseAsInteger.withDefault(1)
};
