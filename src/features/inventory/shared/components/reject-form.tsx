'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, type ReactNode } from 'react';
import { Button } from '@kiranamart/ui-web';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { REASON_MAX, rejectSchema } from '../schemas/reject';

/** Why something is rejected. The person who made it reads the text. */
export function RejectForm({
  name,
  label,
  hint,
  placeholder,
  confirmLabel,
  backLabel,
  saving,
  children,
  onReject,
  onBack
}: {
  /** For screen readers: "Reject adjustment". */
  name: string;
  label: string;
  hint: string;
  placeholder: string;
  confirmLabel: string;
  backLabel: string;
  saving: boolean;
  children?: ReactNode;
  onReject: (reason: string) => void;
  onBack: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAppForm({
    defaultValues: { reason: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: rejectSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => onReject(value.reason.trim())
  });
  return (
    <form
      ref={formRef}
      noValidate
      aria-label={name}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {children}
      <fieldset disabled={saving} className='min-w-0'>
        <form.AppField name='reason'>
          {(field) => (
            <field.TextareaField
              label={label}
              required
              rows={3}
              maxLength={REASON_MAX}
              description={hint}
              placeholder={placeholder}
            />
          )}
        </form.AppField>
      </fieldset>
      <div className='bg-popover mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
        <Button type='submit' variant='destructive' loading={saving}>
          {saving ? 'Rejecting…' : confirmLabel}
        </Button>
        <Button type='button' variant='outline' disabled={saving} onClick={onBack}>
          {backLabel}
        </Button>
      </div>
    </form>
  );
}
