import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { MARK_LABELS } from '../lib/labels';
import type { DocumentMark, VendorApplicationDocument } from '../types';

export interface MarkControls {
  /** False after a decision, or when the page is outdated. */
  enabled: boolean;
  saving: boolean;
  onMark: (documentId: string, mark: DocumentMark) => void;
}

/** OK or Needs change, saved at once. Pressing the chosen one again takes the mark back. */
export function MarkButtons({
  document,
  fileOpened,
  controls
}: {
  document: VendorApplicationDocument;
  /** A file nobody has seen can't be marked. */
  fileOpened: boolean;
  controls: MarkControls;
}) {
  const button = (mark: 'ok' | 'needs_change') => {
    const chosen = document.mark === mark;
    return (
      <Button
        size='lg'
        className='flex-1'
        variant={chosen ? (mark === 'ok' ? 'default' : 'secondary') : 'outline'}
        aria-pressed={chosen}
        disabled={!controls.enabled || !fileOpened || controls.saving}
        // Keeps the keyboard focus here while the mark is saved.
        focusableWhenDisabled
        onClick={() => controls.onMark(document.id, chosen ? 'to_check' : mark)}
      >
        {chosen && <Icons.check aria-hidden='true' />}
        {MARK_LABELS[mark]}
      </Button>
    );
  };
  return (
    <div className='flex flex-col gap-2'>
      {controls.enabled && (
        <div role='group' aria-label='Mark this file' className='flex gap-2'>
          {button('ok')}
          {button('needs_change')}
        </div>
      )}
      {document.marked_by && document.mark !== 'to_check' && (
        <p className='text-muted-foreground text-xs' aria-live='polite'>
          Marked {MARK_LABELS[document.mark]} by {document.marked_by},{' '}
          {formatDateTime(document.marked_at)}
        </p>
      )}
    </div>
  );
}
