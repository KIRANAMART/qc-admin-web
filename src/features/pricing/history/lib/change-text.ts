import { formatPaise } from '@/features/products/lib/money';
import type { PriceChange, PriceSource } from '../../types';

export const SOURCE_LABELS: Record<PriceSource, string> = {
  hand: 'By hand',
  rule: 'Rule',
  file: 'File',
  mrp: 'MRP change',
  vendor: 'Vendor'
};

/** Below the badge: who, which rule, or the new MRP. */
export function changedBy(change: PriceChange): string {
  const { source, changed_by_name: name, rule_name: rule } = change;
  switch (source) {
    case 'rule':
      return [rule ?? 'Deleted rule', name && `started by ${name}`].filter(Boolean).join(', ');
    case 'mrp':
      return `MRP ${formatPaise(change.mrp_paise)}`;
    default:
      return name ?? 'The system';
  }
}

/** "up ₹2.00", "down ₹2.00"; null for the first price. */
export function moveOf({ old_price_paise: old, new_price_paise: next }: PriceChange) {
  if (old === null || old === next) return null;
  return `${next > old ? '▲ up' : '▼ down'} ${formatPaise(Math.abs(next - old))}`;
}
