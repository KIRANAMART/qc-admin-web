import { formatWhen } from '@/features/audit-log/lib/format';
import type { CatalogStatus } from '../types';

export const CATALOG_STATUSES = ['active', 'hidden'] as const satisfies readonly CatalogStatus[];

export const STATUS_LABELS: Record<CatalogStatus, string> = {
  active: 'Active',
  hidden: 'Hidden'
};

/** "1 product", "1,204 products". */
export const countOf = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;

export const productsCount = (n: number) => countOf(n, 'product');

/** "18 Dec, 12:05, by Sana Qureshi". */
export const lastChange = (record: { updated_at: string; updated_by: string | null }) =>
  record.updated_by
    ? `${formatWhen(record.updated_at)}, by ${record.updated_by}`
    : formatWhen(record.updated_at);
