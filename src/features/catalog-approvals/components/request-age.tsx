import {
  daysWaiting,
  LATE_AFTER_DAYS,
  waitingText
} from '@/features/vendor-applications/lib/dates';
import { cn } from '@/lib/utils';
import type { RequestListItem } from '../types';

/** How long the vendor waits for a decision; red from 3 days. Nothing once there is one. */
export function RequestAge({
  request: { status, sent_at }
}: {
  request: Pick<RequestListItem, 'status' | 'sent_at'>;
}) {
  if (status !== 'waiting') return null;
  const days = daysWaiting(sent_at);
  return (
    <span
      className={cn(
        'text-xs',
        days >= LATE_AFTER_DAYS ? 'text-destructive font-semibold' : 'text-muted-foreground'
      )}
    >
      {waitingText(days)}
    </span>
  );
}
