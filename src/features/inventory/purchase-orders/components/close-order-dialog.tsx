'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { REASON_MAX } from '../../shared/schemas/reject';
import type { PurchaseOrder } from '../../types';
import {
  CLOSE_LABELS,
  CLOSE_REASONS,
  closeSchema,
  closeText,
  type CloseInput
} from '../schemas/close';

const DEFAULTS: CloseInput = { reason: 'no_more', other: '' };

/** For pieces that will never come. */
export function CloseOrderDialog({
  order: { number, pieces, received_pieces: came },
  saving,
  onConfirm,
  onClose
}: {
  order: PurchaseOrder;
  saving: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAppForm({
    defaultValues: DEFAULTS,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: closeSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => onConfirm(closeText(value))
  });
  const reason = useSelector(form.store, ({ values }) => values.reason);
  const missing = Math.max(0, pieces - came);
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Close {number}?</DialogTitle>
          <DialogDescription>
            {countOf(missing, 'piece')} {missing === 1 ? 'has' : 'have'} not come. After closing
            they are not on order any more and show on the low stock page again if needed.
          </DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          noValidate
          aria-label={`Close ${number}`}
          className='flex flex-col gap-4'
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <fieldset disabled={saving} className='flex min-w-0 flex-col gap-4'>
            <form.AppField name='reason'>
              {() => (
                <ChoiceCardsField
                  legend='Why'
                  required
                  options={CLOSE_REASONS.map((value) => ({ value, title: CLOSE_LABELS[value] }))}
                />
              )}
            </form.AppField>
            {reason === 'other' && (
              <form.AppField name='other'>
                {(field) => (
                  <field.TextareaField label='Reason' required rows={2} maxLength={REASON_MAX} />
                )}
              </form.AppField>
            )}
          </fieldset>
          <DialogFooter>
            <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button type='submit' loading={saving}>
              Close the order
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
