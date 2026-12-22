import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS } from '../lib/labels';
import type { VendorStatus } from '../types';

export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  return (
    <Badge variant={status === 'active' ? 'success' : 'destructive'}>{STATUS_LABELS[status]}</Badge>
  );
}
