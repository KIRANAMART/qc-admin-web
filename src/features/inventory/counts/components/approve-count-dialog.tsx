import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { signedPaise, stockName } from '../../shared/lib/text';
import type { StockCount } from '../../types';
import { whatChanges, type Marks } from '../lib/review';

/** Says once more what happens to the stock. */
export function ApproveCountDialog({
  count,
  differences,
  marks,
  saving,
  onApprove,
  onCancel
}: {
  count: StockCount;
  differences: NonNullable<StockCount['differences']>;
  marks: Marks;
  saving: boolean;
  onApprove: () => void;
  onCancel: () => void;
}) {
  const { products, short, extra } = whatChanges(differences, marks);
  const [first] = marks.values();
  const again =
    marks.size === 0
      ? null
      : marks.size === 1 && first
        ? `${stockName(first.pack_size)} is counted again in a new count.`
        : `${countOf(marks.size, 'product')} ${marks.size === 1 ? 'is' : 'are'} counted again in a new count.`;
  return (
    <ConfirmDialog
      open
      title={
        products === 0
          ? `Count ${countOf(marks.size, 'product')} again?`
          : `Approve ${countOf(products, 'difference')}?`
      }
      confirmLabel={saving ? 'Saving…' : products === 0 ? 'Start the new count' : 'Approve'}
      saving={saving}
      onConfirm={onApprove}
      onCancel={onCancel}
      details={
        products > 0 && (
          <ul className='list-disc pl-5 text-sm'>
            {short && short.pieces > 0 && (
              <li>
                Short: {countOf(short.pieces, 'piece')}, {signedPaise(-short.paise)}
              </li>
            )}
            {extra && extra.pieces > 0 && (
              <li>
                Extra: {countOf(extra.pieces, 'piece')}, {signedPaise(extra.paise)}
              </li>
            )}
          </ul>
        )
      }
    >
      {products > 0
        ? `The stock of ${countOf(products, 'product')} in ${count.store.name} changes now. This can't be undone, only corrected with an adjustment.`
        : 'No stock changes now.'}
      {again && ` ${again}`}
    </ConfirmDialog>
  );
}
