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
import { toOptions } from '@/features/vendor-applications/lib/labels';
import type { Problem } from '@/features/vendor-applications/lib/problems';
import { useAppForm } from '@/lib/form';
import { useSuspendVendor } from '../api/use-suspend-vendor';
import { useVendor } from '../api/use-vendor';
import { openOrdersText } from '../lib/format';
import { SUSPEND_REASON_LABELS } from '../lib/labels';
import {
  needsNote,
  NOTE_MAX,
  suspendVendorSchema,
  type SuspendVendorInput
} from '../schemas/suspend-vendor';
import type { SwitchBodyProps } from './vendor-switch-dialog';

const empty: SuspendVendorInput = { reason: '', note: '' };
const REASONS = toOptions(SUSPEND_REASON_LABELS);

/** "Suspend X?": what stops, a reason the vendor sees and a note they never see. */
export function SuspendBody({ vendor, onSaving, onDone, onProblem }: SwitchBodyProps) {
  const suspend = useSuspendVendor(vendor.id);
  // A list row doesn't know the open orders; on the vendor page this is loaded already.
  const openOrders = useVendor(vendor.id).data?.open_orders ?? 0;
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const saving = suspend.isPending;

  const form = useAppForm({
    defaultValues: empty,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: suspendVendorSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await suspend.mutateAsync(value);
        toast.success(`${vendor.name} is suspended`);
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
      aria-label={`Suspend ${vendor.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Suspend {vendor.name}?</DialogTitle>
        <DialogDescription>This happens at once. You can reactivate it later.</DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 min-w-0'>
        <FieldGroup>
          <ul className='list-disc pl-5 text-sm'>
            <li>All staff logins are signed out and blocked.</li>
            <li>{hiddenText(vendor.locations)}</li>
            <li>No new orders.</li>
          </ul>
          {openOrders > 0 && (
            <AuthBanner tone='warning'>
              <p>
                <strong>{openOrdersText(openOrders)}.</strong> The vendor can&apos;t update them
                after this. Call the vendor, then finish or cancel them.
              </p>
            </AuthBanner>
          )}
          {problem && (
            <AuthBanner tone='error' requestId={problem.requestId}>
              {problem.message}
            </AuthBanner>
          )}
          <form.AppField
            name='reason'
            children={(field) => (
              <field.SelectField
                label='Reason'
                required
                placeholder='Pick a reason'
                description='The vendor sees this in the SMS and email'
                options={REASONS}
                disabled={saving}
              />
            )}
          />
          <form.Subscribe selector={(state) => needsNote(state.values.reason)}>
            {(required) => (
              <form.AppField
                name='note'
                children={(field) => (
                  <field.TextareaField
                    label={required ? 'Internal note' : 'Internal note (optional)'}
                    required={required}
                    maxLength={NOTE_MAX}
                    showCount
                    rows={2}
                    placeholder='What happened?'
                    description={`Staff only, up to ${NOTE_MAX} letters`}
                  />
                )}
              />
            )}
          </form.Subscribe>
        </FieldGroup>
      </fieldset>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={saving} onClick={onDone}>
          Cancel
        </Button>
        <form.Subscribe selector={(state) => state.values.reason === ''}>
          {(noReason) => (
            <Button type='submit' variant='destructive' loading={saving} disabled={noReason}>
              {saving ? 'Suspending…' : 'Suspend vendor'}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

function hiddenText(locations: number): string {
  if (locations === 0) return 'Products are hidden from customers.';
  const what = locations === 1 ? 'the location' : `all ${locations} locations`;
  return `Products and ${what} are hidden from customers.`;
}
