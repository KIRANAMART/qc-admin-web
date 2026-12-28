import { Badge } from '@kiranamart/ui-web';
import type { PurchaseOrder, PurchaseOrderStatus } from '../../types';

const LOOKS = {
  draft: { label: 'Draft', variant: 'outline' },
  sent: { label: 'Sent', variant: 'info' },
  partly_received: { label: 'Partly received', variant: 'warning' },
  closed: { label: 'Closed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'outline' }
} as const satisfies Record<PurchaseOrderStatus, unknown>;

/** A draft that waits for an approval says so. */
export function PurchaseOrderBadge({
  order: { status, to_approve: waits }
}: {
  order: Pick<PurchaseOrder, 'status' | 'to_approve'>;
}) {
  if (waits) return <Badge variant='warning'>To approve</Badge>;
  return <Badge variant={LOOKS[status].variant}>{LOOKS[status].label}</Badge>;
}
