import type { ComponentProps } from 'react';
import { Badge } from '@kiranamart/ui-web';
import type { CouponStatus } from '../../types';
import { STATUS_LABELS } from '../lib/coupon-text';

const LOOKS: Record<CouponStatus, ComponentProps<typeof Badge>['variant']> = {
  live: 'success',
  starts_later: 'info',
  used_up: 'warning',
  ended: 'outline',
  switched_off: 'destructive'
};

export const CouponStatusBadge = ({ status }: { status: CouponStatus }) => (
  <Badge variant={LOOKS[status]}>{STATUS_LABELS[status]}</Badge>
);
