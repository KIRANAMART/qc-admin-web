'use client';

import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import type { Coupon } from '../../types';
import { useDeleteCoupon } from '../api/use-delete-coupon';

export function DeleteCouponDialog({
  coupon: { id, code },
  onFailed,
  onClose
}: {
  coupon: Coupon;
  onFailed: (error: unknown) => void;
  onClose: () => void;
}) {
  const remove = useDeleteCoupon();
  const confirm = async () => {
    try {
      await remove.mutateAsync(id);
      toast.success(`${code} is deleted`);
    } catch (error) {
      onFailed(error);
    }
    onClose();
  };
  return (
    <ConfirmDialog
      open
      title={`Delete ${code}?`}
      confirmLabel='Delete coupon'
      destructive
      saving={remove.isPending}
      onConfirm={() => void confirm()}
      onCancel={onClose}
    >
      Nobody has used it yet, so it can be deleted. This can&apos;t be undone.
    </ConfirmDialog>
  );
}
