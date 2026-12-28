import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import type { StockCount } from '../../types';

/** Not counted is not the same as nothing there. */
export function FinishCountDialog({
  count: { counted, products },
  saving,
  onFinish,
  onCancel
}: {
  count: StockCount;
  saving: boolean;
  onFinish: () => void;
  onCancel: () => void;
}) {
  const left = products - counted;
  return (
    <ConfirmDialog
      open
      title={`${countOf(left, 'product')} ${left === 1 ? 'is' : 'are'} not counted yet`}
      confirmLabel={saving ? 'Finishing…' : `Finish with ${counted.toLocaleString('en-IN')}`}
      cancelLabel='Go on counting'
      saving={saving}
      onConfirm={onFinish}
      onCancel={onCancel}
    >
      <span className='block'>
        They stay as they are in the system. Only the {counted.toLocaleString('en-IN')} counted ones
        go to the review.
      </span>
      <span className='mt-2 block'>If a product is not on the shelf, type 0 for it.</span>
    </ConfirmDialog>
  );
}
