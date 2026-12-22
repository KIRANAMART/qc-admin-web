import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS } from '../lib/format';
import type { CityStatus } from '../types';

const VARIANT = { live: 'success', coming_soon: 'info' } as const;

/** Live (green) or Coming soon (blue), as in STR-W1. */
export function CityStatusBadge({ status }: { status: CityStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}
