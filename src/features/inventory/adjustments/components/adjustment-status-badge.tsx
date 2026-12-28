import { Badge } from '@kiranamart/ui-web';
import type { AdjustmentStatus } from '../../types';

const LOOKS = {
  saved: { label: 'Saved', variant: 'success' },
  waiting: { label: 'Waiting', variant: 'warning' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  reversed: { label: 'Reversed', variant: 'outline' }
} as const satisfies Record<AdjustmentStatus, unknown>;

export const AdjustmentStatusBadge = ({ status }: { status: AdjustmentStatus }) => (
  <Badge variant={LOOKS[status].variant}>{LOOKS[status].label}</Badge>
);
