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
import { useAppForm } from '@/lib/form';
import { useRejectApplication } from '../api/use-reject-application';
import { applicationName } from '../lib/application';
import { focusFirstError } from '../lib/focus-first-error';
import { REJECT_REASON_LABELS, toOptions } from '../lib/labels';
import type { Problem } from '../lib/problems';
import {
  needsNote,
  NOTE_MAX,
  rejectApplicationSchema,
  type RejectApplicationInput
} from '../schemas/reject-application';
import type { DecisionBodyProps } from './decision-dialog';

const empty: RejectApplicationInput = { reason: '', note: '' };
const REASONS = toOptions(REJECT_REASON_LABELS);

/** "Reject X?": one reason the vendor sees, and a note they never see. */
export function RejectBody({ application, onSaving, onDone, onProblem }: DecisionBodyProps) {
  const reject = useRejectApplication(application);
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const name = applicationName(application);
  const saving = reject.isPending;

  const form = useAppForm({
    defaultValues: empty,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: rejectApplicationSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await reject.mutateAsync(value);
        toast.success(`${name} was rejected`);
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
      aria-label={`Reject ${name}`}
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Reject {name}?</DialogTitle>
        <DialogDescription>
          This is final. If the vendor can fix the problem, use Request changes instead.
        </DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 min-w-0'>
        <FieldGroup>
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
                description='The vendor sees this'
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
                    description='Staff only, the vendor never sees it'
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
        <Button type='submit' variant='destructive' loading={saving}>
          {saving ? 'Rejecting…' : 'Reject application'}
        </Button>
      </DialogFooter>
    </form>
  );
}
