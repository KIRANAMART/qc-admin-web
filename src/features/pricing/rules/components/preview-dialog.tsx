import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import type { RulePreview } from '../../types';
import { changedPrices, previewLines } from '../lib/rule-text';

/** "What changes", always shown before a rule is saved. */
export function PreviewDialog({
  name,
  preview,
  saving,
  onConfirm,
  onCancel
}: {
  /** "Snacks and biscuits, Bengaluru, buying cost + 15%" */
  name: string;
  preview: RulePreview;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const changed = changedPrices(preview);
  const lines = previewLines(preview);
  return (
    <ConfirmDialog
      open
      title={
        changed === 0
          ? 'No price changes now'
          : `${countOf(changed, 'price')} ${changed === 1 ? 'changes' : 'change'}`
      }
      confirmLabel='Save rule'
      saving={saving}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <span className='block'>
        {name}
        {lines.length > 0 ? ':' : '. It counts for new products too.'}
      </span>
      {lines.map((line) => (
        <span key={line} className='mt-2 block'>
          {line}
        </span>
      ))}
    </ConfirmDialog>
  );
}
