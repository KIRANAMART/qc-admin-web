import { cn } from '@/lib/utils';
import { daysWaiting, LATE_AFTER_DAYS, waitingText } from '../lib/dates';
import type { VendorApplicationListItem } from '../types';

/** How long the application waits; red from 3 days while it is our turn, "Closed" after a decision. */
export function WaitingTime({
  application: { status, submitted_at }
}: {
  application: Pick<VendorApplicationListItem, 'status' | 'submitted_at'>;
}) {
  if (!submitted_at) return null;
  const closed = status === 'approved' || status === 'rejected';
  const days = daysWaiting(submitted_at);
  const late = status === 'submitted' && days >= LATE_AFTER_DAYS;
  return (
    <span
      className={cn('text-xs', late ? 'text-destructive font-semibold' : 'text-muted-foreground')}
    >
      {closed ? 'Closed' : waitingText(days)}
    </span>
  );
}
