import { Badge } from '@kiranamart/ui-web';
import { STATUS_LABELS } from '../lib/format';
import type { ProductStatus } from '../types';

const VARIANTS = { active: 'success', draft: 'warning', hidden: 'secondary' } as const;

export const ProductStatusBadge = ({ status }: { status: ProductStatus }) => (
  <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>
);
