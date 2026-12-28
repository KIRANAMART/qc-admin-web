import { todayInIst } from '@/features/audit-log/lib/url-state';

export const RANGES = ['7d', '30d', '90d', '365d', 'custom'] as const;
export type Range = (typeof RANGES)[number];

export const RANGE_LABELS: Record<Range, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '365d': 'Last 365 days',
  custom: 'Own dates'
};

const LENGTH = { '7d': 7, '30d': 30, '90d': 90, '365d': 365 } as const;
const DAY = 24 * 3600 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export type Days = { from: string; to?: string } | { problem: string };

/** First and last day, both included, Indian time. */
export function daysOf(
  { range, from, to }: { range: Range; from: string | null; to: string | null },
  most: number,
  now = Date.now()
): Days {
  if (range !== 'custom') return { from: todayInIst(now - (LENGTH[range] - 1) * DAY) };
  if (!from || !to || !DATE.test(from) || !DATE.test(to)) {
    return { problem: 'Pick a first and a last day.' };
  }
  if (from > to) return { problem: 'The first day is after the last day.' };
  return (Date.parse(to) - Date.parse(from)) / DAY + 1 > most
    ? { problem: `Choose at most ${most} days.` }
    : { from, to };
}
