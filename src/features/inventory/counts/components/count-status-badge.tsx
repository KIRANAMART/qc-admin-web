import { Badge } from '@kiranamart/ui-web';
import type { CountStatus } from '../../types';
import { COUNT_STATUS_LABELS } from '../lib/count-text';

const LOOKS = {
  counting: 'info',
  to_review: 'warning',
  finished: 'success',
  rejected: 'destructive',
  cancelled: 'outline'
} as const satisfies Record<CountStatus, unknown>;

export const CountStatusBadge = ({ status }: { status: CountStatus }) => (
  <Badge variant={LOOKS[status]}>{COUNT_STATUS_LABELS[status]}</Badge>
);
