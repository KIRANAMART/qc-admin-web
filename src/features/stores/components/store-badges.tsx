import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS, TYPE_LABELS } from '../lib/format';
import type { StoreStatus, StoreType } from '../types';

const STATUS_VARIANT = { open: 'success', closed: 'destructive', setup: 'warning' } as const;
const TYPE_VARIANT = { company: 'outline', franchise: 'info' } as const;

/** Open (green), Closed (red) or Setup (amber), as in STR-W2. */
export function StoreStatusBadge({ status }: { status: StoreStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function StoreTypeBadge({ type }: { type: StoreType }) {
  return <Badge variant={TYPE_VARIANT[type]}>{TYPE_LABELS[type]}</Badge>;
}
