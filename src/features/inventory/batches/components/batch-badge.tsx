import { Badge } from '@kiranamart/ui-web';
import type { StockBatch } from '../../types';
import { isOver } from '../lib/batch-text';

export function BatchBadge({ batch, soonDays }: { batch: StockBatch; soonDays: number }) {
  if (batch.days_left === null) return <Badge variant='outline'>No date</Badge>;
  if (isOver(batch)) return <Badge variant='destructive'>Take off</Badge>;
  return batch.days_left <= soonDays ? (
    <Badge variant='warning'>Ends soon</Badge>
  ) : (
    <Badge variant='success'>Good</Badge>
  );
}
