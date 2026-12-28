import { Badge } from '@kiranamart/ui-web';
import type { GoodsReceiptLine } from '../../types';
import { checkOf, type LineCheck } from '../lib/line-state';

const LOOKS = {
  not_counted: { label: 'Not counted', variant: 'outline' },
  short: { label: 'Short', variant: 'warning' },
  refused: { label: 'Refused', variant: 'warning' },
  extra: { label: 'Extra', variant: 'info' },
  ok: { label: 'OK', variant: 'success' }
} as const satisfies Record<LineCheck, unknown>;

export function LineCheckBadge({ line }: { line: GoodsReceiptLine }) {
  const { label, variant } = LOOKS[checkOf(line)];
  return <Badge variant={variant}>{label}</Badge>;
}
