import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';

export function CancelCountDialog({
  counted,
  saving,
  onConfirm,
  onCancel
}: {
  counted: number;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open
      title='Cancel this count?'
      confirmLabel='Cancel count'
      cancelLabel='Go on counting'
      destructive
      saving={saving}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {counted > 0 &&
        `The ${counted === 1 ? 'counted number is' : `${counted.toLocaleString('en-IN')} counted numbers are`} thrown away. `}
      The stock does not change. The count stays in the list as Cancelled.
    </ConfirmDialog>
  );
}
