import { parseAsString, parseAsStringLiteral } from 'nuqs';

export const RANGES = ['today', '7d', '30d', 'custom'] as const;
export type Range = (typeof RANGES)[number];

export const RANGE_LABELS: Record<Range, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  custom: 'Custom dates'
};

/** Most days one query may cover (backend IAM-B4 rule). */
export const MAX_DAYS = 90;

/**
 * Everything the audit log shows is in the URL, so a filtered view (or one open entry)
 * can be shared (IAM-W4.1 / W4.2). Defaults are left out of the URL.
 */
export const auditUrlState = {
  actor: parseAsString,
  module: parseAsString,
  action: parseAsString,
  range: parseAsStringLiteral(RANGES).withDefault('7d'),
  from: parseAsString,
  to: parseAsString,
  record: parseAsString.withDefault(''),
  cursor: parseAsString,
  entry: parseAsString
};

export interface AuditFilters {
  actor: string | null;
  module: string | null;
  action: string | null;
  range: Range;
  from: string | null;
  to: string | null;
  record: string;
}

export const hasActiveFilters = (f: AuditFilters) =>
  f.actor !== null || f.module !== null || f.action !== null || f.record.trim() !== '';

const DAY = 24 * 3600 * 1000;
const IST_OFFSET = '+05:30';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in IST as YYYY-MM-DD. */
export function todayInIst(now: number = Date.now()): string {
  return new Date(now + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

export type TimeWindow = { ok: true; from?: string; to?: string } | { ok: false; message: string };

/**
 * The from/to the backend gets. 7 days = backend default (nothing sent). Custom dates are
 * whole IST days, at most 90 days.
 */
export function timeWindow(
  f: Pick<AuditFilters, 'range' | 'from' | 'to'>,
  now = Date.now()
): TimeWindow {
  switch (f.range) {
    case '7d':
      return { ok: true };
    case 'today':
      return { ok: true, from: `${todayInIst(now)}T00:00:00${IST_OFFSET}` };
    case '30d':
      // A whole day, not "now": `from` is part of the query key, and a new key on every render asks without end.
      return { ok: true, from: `${todayInIst(now - 30 * DAY)}T00:00:00${IST_OFFSET}` };
    case 'custom': {
      if (!f.from || !f.to || !DATE.test(f.from) || !DATE.test(f.to)) {
        return { ok: false, message: 'Pick a start and an end date.' };
      }
      if (f.from > f.to) return { ok: false, message: 'The start date is after the end date.' };
      const days = (Date.parse(f.to) - Date.parse(f.from)) / DAY + 1;
      if (days > MAX_DAYS) return { ok: false, message: `Pick at most ${MAX_DAYS} days.` };
      return {
        ok: true,
        from: `${f.from}T00:00:00${IST_OFFSET}`,
        to: `${f.to}T23:59:59${IST_OFFSET}`
      };
    }
  }
}

/** "Last 7 days", "12 Dec - 20 Dec" (for the page footer and chip). */
export function rangeLabel(f: Pick<AuditFilters, 'range' | 'from' | 'to'>): string {
  if (f.range === 'custom' && f.from && f.to) return `${f.from} to ${f.to}`;
  return RANGE_LABELS[f.range];
}
