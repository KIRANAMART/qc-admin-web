import { Badge } from '@kiranamart/ui-web';
import type { LowStockStatus } from '../../types';

const LOOKS = {
  out: { label: 'Out of stock', variant: 'destructive' },
  low: { label: 'Low', variant: 'warning' },
  enough_ordered: { label: 'Enough ordered', variant: 'info' }
} as const satisfies Record<LowStockStatus, unknown>;

export const LowStockBadge = ({ status }: { status: LowStockStatus }) => (
  <Badge variant={LOOKS[status].variant}>{LOOKS[status].label}</Badge>
);
