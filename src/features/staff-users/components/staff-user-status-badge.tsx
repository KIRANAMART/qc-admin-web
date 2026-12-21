import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS } from '../lib/format';
import type { StaffStatus } from '../types';

const VARIANT = { active: 'success', invited: 'info', inactive: 'outline' } as const;

/** Active (green), Invited (blue), Inactive (grey) as in IAM-W2. */
export function StaffUserStatusBadge({ status }: { status: StaffStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}
