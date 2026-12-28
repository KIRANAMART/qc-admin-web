'use client';

import { useRouter } from 'next/navigation';
import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { inwardHref } from '../../shared/lib/paths';
import type { GoodsReceipt } from '../../types';
import { useThrowAwayReceipt } from '../api/use-throw-away-receipt';

/** For a wrong start. After Finish it is not possible any more. */
export function StopReceivingDialog({
  receipt,
  receiptKey,
  onClosed,
  onCancel
}: {
  receipt: GoodsReceipt;
  receiptKey: string;
  onClosed: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const throwAway = useThrowAwayReceipt(receiptKey);
  async function confirm() {
    try {
      await throwAway.mutateAsync();
      toast.success(`${receipt.number} is thrown away. The order is as before`);
      router.push(inwardHref({ store: receipt.store.code }));
    } catch (error) {
      onCancel();
      if (error instanceof ApiError && error.code === 'RECEIPT_NOT_COUNTING') return onClosed();
      toast.error(toProblem(error, 'It was not thrown away. Try again.').message);
    }
  }
  return (
    <ConfirmDialog
      open
      title='Stop receiving?'
      confirmLabel='Throw away'
      cancelLabel='Go on counting'
      destructive
      saving={throwAway.isPending}
      onConfirm={() => void confirm()}
      onCancel={onCancel}
    >
      The counted numbers are thrown away. The stock and the order don&apos;t change, and you can
      start again at any time.
    </ConfirmDialog>
  );
}
