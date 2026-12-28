'use client';

import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { stockName } from '../../shared/lib/text';
import type { StockItem } from '../../types';
import { useStopKeeping } from '../api/use-stop-keeping';

/** The row leaves the list; receiving the product again brings it back. */
export function StopKeepingDialog({
  item,
  onClose
}: {
  item: StockItem | null;
  onClose: () => void;
}) {
  const stop = useStopKeeping();
  if (!item) return null;
  const name = stockName(item.pack_size);
  return (
    <ConfirmDialog
      open
      title='Stop keeping this product here?'
      confirmLabel='Stop keeping it'
      destructive
      saving={stop.isPending}
      onConfirm={() =>
        stop.mutate(item.id, {
          onSuccess: () => toast.success(`${name} is not kept in ${item.store.name} any more`),
          onError: (error) =>
            toast.error(toProblem(error, 'That was not saved. Try again.').message),
          onSettled: onClose
        })
      }
      onCancel={onClose}
    >
      <span className='block'>
        <strong>{name}</strong> leaves the stock list of {item.store.name}. Customers no longer see
        it there. Its movements stay.
      </span>
      <span className='mt-2 block'>
        Other stores are not touched. It comes back by itself when goods are received.
      </span>
    </ConfirmDialog>
  );
}
