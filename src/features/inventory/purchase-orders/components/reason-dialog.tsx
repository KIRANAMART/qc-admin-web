'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { REASON_MAX, rejectSchema } from '../../shared/schemas/reject';

/** A step that needs a reason somebody else will read. */
export function ReasonDialog({
  title,
  children,
  hint,
  placeholder,
  confirmLabel,
  cancelLabel = 'Cancel',
  saving,
  onConfirm,
  onClose
}: {
  title: string;
  children: ReactNode;
  hint?: string;
  placeholder: string;
  confirmLabel: string;
  cancelLabel?: string;
  saving: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAppForm({
    defaultValues: { reason: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: rejectSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => onConfirm(value.reason.trim())
  });
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{children}</DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          noValidate
          aria-label={title}
          className='flex flex-col gap-4'
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <fieldset disabled={saving} className='min-w-0'>
            <form.AppField name='reason'>
              {(field) => (
                <field.TextareaField
                  label='Why'
                  required
                  rows={2}
                  maxLength={REASON_MAX}
                  description={hint}
                  placeholder={placeholder}
                />
              )}
            </form.AppField>
          </fieldset>
          <DialogFooter>
            <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
              {cancelLabel}
            </Button>
            <Button type='submit' variant='destructive' loading={saving}>
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
