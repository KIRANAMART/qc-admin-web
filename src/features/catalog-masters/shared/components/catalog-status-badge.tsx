import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS } from '../lib/format';
import type { CatalogStatus } from '../types';

export function CatalogStatusBadge({ status }: { status: CatalogStatus }) {
  return (
    <Badge variant={status === 'active' ? 'success' : 'secondary'}>{STATUS_LABELS[status]}</Badge>
  );
}
