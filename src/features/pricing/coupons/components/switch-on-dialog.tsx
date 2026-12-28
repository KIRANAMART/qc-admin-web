'use client';

import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import type { Coupon } from '../../types';
import { useSwitchCouponOn } from '../api/use-switch-coupon-on';
import { inPlaces, placeNames } from '../lib/coupon-text';
import { DAY_END, DAY_START, isAhead, longMoment } from '../lib/ist';

export function SwitchOnDialog({
  coupon,
  onFailed,
  onClose
}: {
  coupon: Coupon;
  onFailed: (error: unknown) => void;
  onClose: () => void;
}) {
  const switchOn = useSwitchCouponOn();
  const { id, code, starts_at: start, ends_at: end, total_limit: limit, used_count: used } = coupon;
  const later = isAhead(start);
  const confirm = async () => {
    try {
      await switchOn.mutateAsync({ id });
      toast.success(`${code} is switched on`);
    } catch (error) {
      onFailed(error);
    }
    onClose();
  };
  return (
    <ConfirmDialog
      open
      title={`Switch on ${code}?`}
      confirmLabel='Switch on'
      saving={switchOn.isPending}
      onConfirm={() => void confirm()}
      onCancel={onClose}
    >
      Customers in {inPlaces(coupon.scope_type, placeNames(coupon))} can use it{' '}
      {later ? `from ${longMoment(start, DAY_START)}` : 'again at once'}, until{' '}
      {longMoment(end, DAY_END)}.
      {limit !== null && (
        <>
          {' '}
          <strong>
            {(limit - used).toLocaleString('en-IN')} of {limit.toLocaleString('en-IN')}
          </strong>{' '}
          uses are left.
        </>
      )}
    </ConfirmDialog>
  );
}
