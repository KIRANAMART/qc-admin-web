'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import {
  Button,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FieldGroup,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import type { Problem } from '@/features/vendor-applications/lib/problems';
import { useAppForm } from '@/lib/form';
import { useReactivateVendor } from '../api/use-reactivate-vendor';
import { licenceWarning, suspendReasonText } from '../lib/format';
import { reactivateVendorSchema, type ReactivateVendorInput } from '../schemas/reactivate-vendor';
import { NOTE_MAX } from '../schemas/suspend-vendor';
import type { SwitchBodyProps } from './vendor-switch-dialog';

const empty: ReactivateVendorInput = { note: '' };

/** "Reactivate X?": what starts again, why it was suspended, and an optional note. */
export function ReactivateBody({ vendor, onSaving, onDone, onProblem }: SwitchBodyProps) {
  const reactivate = useReactivateVendor(vendor.id);
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const saving = reactivate.isPending;
  const reason = vendor.suspension && suspendReasonText(vendor.suspension);
  const licence = licenceWarning(vendor.licenceEndsOn);

  const form = useAppForm({
    defaultValues: empty,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: reactivateVendorSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await reactivate.mutateAsync(value);
        toast.success(`${vendor.name} is active again`);
        onDone();
      } catch (error) {
        setProblem(onProblem(error));
      } finally {
        onSaving(false);
      }
    }
  });

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Reactivate ${vendor.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Reactivate {vendor.name}?</DialogTitle>
        <DialogDescription>
          Staff can sign in again with their old password. Products and open locations show to
          customers straight away.
        </DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 min-w-0'>
        <FieldGroup>
          {reason && (
            <p className='text-sm'>
              It was suspended for: <strong>{reason}</strong>. Check that this is solved.
            </p>
          )}
          {licence && <AuthBanner tone='warning'>{licence}.</AuthBanner>}
          {problem && (
            <AuthBanner tone='error' requestId={problem.requestId}>
              {problem.message}
            </AuthBanner>
          )}
          <form.AppField
            name='note'
            children={(field) => (
              <field.TextareaField
                label='Internal note (optional)'
                maxLength={NOTE_MAX}
                showCount
                rows={2}
                description={`Staff only, up to ${NOTE_MAX} letters`}
              />
            )}
          />
        </FieldGroup>
      </fieldset>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={saving} onClick={onDone}>
          Cancel
        </Button>
        <Button type='submit' loading={saving}>
          {saving ? 'Reactivating…' : 'Reactivate vendor'}
        </Button>
      </DialogFooter>
    </form>
  );
}
