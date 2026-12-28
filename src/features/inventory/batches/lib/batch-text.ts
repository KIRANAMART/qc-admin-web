import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatDay } from '@/features/vendor-applications/lib/dates';
import { moveDay } from '../../shared/lib/sell-until';
import type { BatchTab, StockBatch } from '../../types';

/** What each tab holds. The generated type of `meta.tabs` is only "string". */
export type TabTotals = Record<BatchTab, { batches: number; pieces: number; value_paise: number }>;

export const totalsOf = (meta: { tabs?: unknown } | undefined) =>
  meta?.tabs && typeof meta.tabs === 'object' ? (meta.tabs as TabTotals) : undefined;

export const isOver = ({ days_left: days }: Pick<StockBatch, 'days_left'>) =>
  days !== null && days < 0;

/** Until the last day to sell: "Today", "5 days" or "Over since 28 Dec". */
export function timeLeft({ days_left: days, sell_until: until }: StockBatch): string {
  if (days === null || until === null) return 'No date';
  if (days < 0) return `Over since ${formatDay(moveDay(until, 1))}`;
  return days === 0 ? 'Today' : countOf(days, 'day');
}

export const batchName = ({ batch_number: number }: Pick<StockBatch, 'batch_number'>) =>
  number ?? 'No number';

/** Where it came from. */
export const cameText = ({ received_on: day, supplier_name: supplier }: StockBatch) =>
  `Came ${formatDay(day)}${supplier ? `, ${supplier}` : ''}`;
