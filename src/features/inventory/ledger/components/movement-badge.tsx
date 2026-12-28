import { Badge } from '@kiranamart/ui-web';
import type { MovementType } from '../../types';
import { MOVEMENT_LABELS } from '../lib/movement-text';

const LOOKS: Partial<Record<MovementType, 'success' | 'info' | 'warning'>> = {
  receive: 'success',
  sale: 'info',
  count: 'warning'
};

export const MovementBadge = ({ type }: { type: MovementType }) => (
  <Badge variant={LOOKS[type] ?? 'outline'}>{MOVEMENT_LABELS[type]}</Badge>
);
