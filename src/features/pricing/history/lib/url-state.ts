import { parseAsString, parseAsStringLiteral } from 'nuqs';
import { MAX_DAYS, todayInIst } from '@/features/audit-log/lib/url-state';
import type { PriceSource } from '../../types';

export const HISTORY_OF = ['stores', 'vendors'] as const;
export const RANGES = ['today', '7d', '30d', '90d', 'custom'] as const;
export type HistoryRange = (typeof RANGES)[number];

export const RANGE_LABELS: Record<HistoryRange, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  custom: 'Own dates'
};

const SOURCES = ['hand', 'rule', 'file', 'mrp', 'vendor'] as const satisfies PriceSource[];

/** All of it is in the URL, so one view or one product can be shared. */
export const historyUrlState = {
  tab: parseAsStringLiteral(HISTORY_OF).withDefault('stores'),
  q: parseAsString.withDefault(''),
  /** Code of a store. */
  store: parseAsString,
  source: parseAsStringLiteral(SOURCES),
  range: parseAsStringLiteral(RANGES).withDefault('7d'),
  from: parseAsString,
  to: parseAsString,
  cursor: parseAsString,
  /** One product: the id of the pack size with the code of the store, or the listing of a vendor. */
  item: parseAsString,
  at: parseAsString,
  listing: parseAsString
};

const DAY = 24 * 3600 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export type Days = { from?: string; to?: string } | { problem: string };

/** First and last day, both included, Indian time. The last 7 days are the default of the backend. */
export function daysOf(
  { range, from, to }: { range: HistoryRange; from: string | null; to: string | null },
  now = Date.now()
): Days {
  const back = (days: number) => ({ from: todayInIst(now - (days - 1) * DAY) });
  switch (range) {
    case 'today':
      return back(1);
    case '7d':
      return {};
    case '30d':
      return back(30);
    case '90d':
      return back(90);
    case 'custom': {
      if (!from || !to || !DATE.test(from) || !DATE.test(to)) {
        return { problem: 'Pick a first and a last day.' };
      }
      if (from > to) return { problem: 'The first day is after the last day.' };
      return (Date.parse(to) - Date.parse(from)) / DAY + 1 > MAX_DAYS
        ? {
            problem: `That is more than ${MAX_DAYS} days. Pick a shorter time, or open one product to see its whole history.`
          }
        : { from, to };
    }
  }
}
