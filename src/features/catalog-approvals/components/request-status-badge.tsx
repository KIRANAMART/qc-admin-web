import { Badge } from '@kiranamart/ui-web';
import { outcomeLabel } from '../lib/labels';
import type { RequestListItem } from '../types';

const VARIANTS = {
  waiting: 'info',
  approved: 'success',
  rejected: 'destructive',
  withdrawn: 'outline'
} as const;

export const RequestStatusBadge = ({
  request
}: {
  request: Pick<RequestListItem, 'status' | 'decision'>;
}) => <Badge variant={VARIANTS[request.status]}>{outcomeLabel(request)}</Badge>;
