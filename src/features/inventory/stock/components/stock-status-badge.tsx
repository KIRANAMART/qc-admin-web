import { Badge } from '@kiranamart/ui-web';
import type { StockStatus } from '../../types';

const LOOKS = {
  in_stock: { label: 'In stock', variant: 'success' },
  low: { label: 'Low', variant: 'warning' },
  out: { label: 'Out of stock', variant: 'destructive' }
} as const satisfies Record<StockStatus, unknown>;

export const StockStatusBadge = ({ status }: { status: StockStatus }) => (
  <Badge variant={LOOKS[status].variant}>{LOOKS[status].label}</Badge>
);
