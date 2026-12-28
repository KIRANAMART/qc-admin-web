import { MAX_DAYS, todayInIst } from '@/features/audit-log/lib/url-state';
import type { ReportRange } from './url-state';

const DAY = 24 * 3600 * 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export type ReportDays = { from?: string; to?: string } | { problem: string };

/** First and last day the orders were placed, Indian time. The last 30 days are the default of the backend. */
export function reportDays(
  { range, from, to }: { range: ReportRange; from: string | null; to: string | null },
  now = Date.now()
): ReportDays {
  switch (range) {
    case 'today':
      return { from: todayInIst(now) };
    case '7d':
      return { from: todayInIst(now - 6 * DAY) };
    case '30d':
      return {};
    case 'month':
      return { from: `${todayInIst(now).slice(0, 7)}-01` };
    case 'custom': {
      if (!from || !to || !DATE.test(from) || !DATE.test(to)) {
        return { problem: 'Pick a first and a last day.' };
      }
      if (from > to) return { problem: 'The first day is after the last day.' };
      const days = (Date.parse(to) - Date.parse(from)) / DAY + 1;
      return days > MAX_DAYS
        ? { problem: `Pick ${MAX_DAYS} days or less. This is ${days} days.` }
        : { from, to };
    }
  }
}
