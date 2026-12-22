import { Badge } from '@kiranamart/ui-web';
import { LOCATION_STATUS_LABELS } from '../lib/labels';
import type { VendorLocationStatus } from '../types';

const VARIANTS = { open: 'success', closed: 'secondary', setup: 'warning' } as const;

export function LocationStatusBadge({ status }: { status: VendorLocationStatus }) {
  return <Badge variant={VARIANTS[status]}>{LOCATION_STATUS_LABELS[status]}</Badge>;
}
