import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { daysUntil } from '@/features/vendor-applications/lib/dates';
import type { PurchaseOrder, PurchaseOrderDetail } from '../../types';

/** "2 days late"; null while the delivery can still come in time. */
export const lateText = (
  { late, expected_on: day }: Pick<PurchaseOrder, 'late' | 'expected_on'>,
  now = Date.now()
) => (late ? `${countOf(Math.max(1, -daysUntil(day, now)), 'day')} late` : null);

type OrderEvent = PurchaseOrderDetail['history'][number];

/** The rest of a sentence that starts with a name: "sent the order by email". */
export function eventText({ type, note }: Pick<OrderEvent, 'type' | 'note'>): string {
  switch (type) {
    case 'created':
      return 'made the draft';
    case 'edited':
      return 'changed the draft';
    case 'approval_asked':
      return 'asked for approval';
    case 'sent_back':
      return `sent it back: ${note ?? 'no reason'}`;
    case 'sent':
      return note ? `sent the order to ${note}` : 'sent the order by hand';
    case 'received':
      return `received goods${note ? `, ${note}` : ''}`;
    case 'closed':
      return note ? `closed the order: ${note}` : 'closed the order, all pieces came';
    case 'cancelled':
      return `cancelled the order${note ? `: ${note}` : ''}`;
  }
}
