'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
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
import { useRejectRequest } from '../api/use-reject-request';
import { REJECT_REASON_LABELS } from '../lib/labels';
import { decisionProblem } from '../lib/problems';
import {
  MESSAGE_MAX,
  needsMessage,
  rejectRequestSchema,
  toRejectBody,
  type RejectRequestInput
} from '../schemas/reject-request';
import type { ProductRequest } from '../types';

const empty: RejectRequestInput = { reason: '', message: '' };
const REASONS = toOptions(REJECT_REASON_LABELS);

interface Props {
  request: ProductRequest;
  onClose: () => void;
  /** Someone else was first: the page must be loaded again. */
  onOutdated: (text: string) => void;
}

/** "Reject X?": the vendor sees the reason and the message word for word. */
export function RejectDialog({ open, ...props }: Props & { open: boolean }) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !saving && props.onClose()}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg'>
        <RejectForm {...props} onSaving={setSaving} />
      </DialogContent>
    </Dialog>
  );
}

function RejectForm({
  request,
  onClose,
  onOutdated,
  onSaving
}: Props & { onSaving: (saving: boolean) => void }) {
  const reject = useRejectRequest(request);
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const saving = reject.isPending;

  const form = useAppForm({
    defaultValues: empty,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: rejectRequestSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await reject.mutateAsync(toRejectBody(value));
        toast.success(`${request.name} was rejected`);
        onClose();
      } catch (error) {
        const failed = "Couldn't reject the request. Try again.";
        setProblem(decisionProblem(error, { failed, onOutdated }));
      } finally {
        onSaving(false);
      }
    }
  });

  return (
    <form
      ref={formRef}
      noValidate
      aria-label={`Reject ${request.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Reject {request.name}?</DialogTitle>
        <DialogDescription>
          {request.vendor.name} gets an SMS and sees this in the vendor portal. They can fix it and
          send it again.
        </DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 min-w-0'>
        <FieldGroup>
          {problem && (
            <AuthBanner tone='error' requestId={problem.requestId}>
              {problem.message}
            </AuthBanner>
          )}
          <form.AppField name='reason'>
            {(field) => (
              <field.SelectField
                label='Reason'
                required
                placeholder='Pick a reason'
                options={REASONS}
                disabled={saving}
              />
            )}
          </form.AppField>
          <form.Subscribe selector={(state) => needsMessage(state.values.reason)}>
            {(required) => (
              <form.AppField name='message'>
                {(field) => (
                  <field.TextareaField
                    label='Message to vendor'
                    required={required}
                    maxLength={MESSAGE_MAX}
                    showCount
                    rows={3}
                    placeholder='What should they fix?'
                    description={`Up to ${MESSAGE_MAX} letters. Required for Other`}
                  />
                )}
              </form.AppField>
            )}
          </form.Subscribe>
        </FieldGroup>
      </fieldset>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
          Cancel
        </Button>
        <Button type='submit' variant='destructive' loading={saving}>
          {saving ? 'Rejecting…' : 'Reject request'}
        </Button>
      </DialogFooter>
    </form>
  );
}
