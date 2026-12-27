'use client';

import { Button } from '@kiranamart/ui-web';

/** The bottom of a panel: Save and Cancel, or only Close when nothing can be changed. */
export function PanelActions({
  label,
  savingLabel,
  saving,
  disabled,
  readOnly,
  onCancel
}: {
  label: string;
  savingLabel: string;
  saving: boolean;
  disabled: boolean;
  readOnly: boolean;
  onCancel: () => void;
}) {
  return (
    <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
      {!readOnly && (
        <Button type='submit' loading={saving} disabled={disabled}>
          {saving ? savingLabel : label}
        </Button>
      )}
      <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
        {readOnly ? 'Close' : 'Cancel'}
      </Button>
    </div>
  );
}
