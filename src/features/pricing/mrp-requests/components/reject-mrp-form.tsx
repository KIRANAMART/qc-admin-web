'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { useAppForm } from '@/lib/form';
import type { MrpRequest } from '../../types';
import { useRejectMrpRequest } from '../api/use-reject-mrp-request';
import {
  emptyReject,
  MESSAGE_MAX,
  REJECT_REASONS,
  rejectMrpSchema,
  toRejectMrpBody
} from '../schemas/reject-mrp';

const OPTIONS = Object.entries(REJECT_REASONS).map(([value, title]) => ({
  value,
  title,
  hint: value === 'other' ? 'Write a message' : undefined
}));

/** The vendor sees the reason and the message word for word. */
export function RejectMrpForm({
  request,
  onBack,
  onDone,
  onSend,
  onRefused
}: {
  request: MrpRequest;
  onBack: () => void;
  onDone: () => void;
  onSend: () => void;
  onRefused: (error: unknown) => void;
}) {
  const reject = useRejectMrpRequest(request.id);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useAppForm({
    defaultValues: emptyReject,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: rejectMrpSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      onSend();
      try {
        await reject.mutateAsync(toRejectMrpBody(value));
      } catch (error) {
        return onRefused(error);
      }
      toast.success(`${request.number} was rejected`);
      onDone();
    }
  });
  return (
    <form
      ref={formRef}
      noValidate
      aria-label='Reject MRP request'
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset disabled={reject.isPending} className='flex min-w-0 flex-col gap-5'>
        <form.AppField name='reason'>
          {() => (
            <ChoiceCardsField
              legend='Why not'
              required
              options={OPTIONS}
              disabled={reject.isPending}
            />
          )}
        </form.AppField>
        <form.Subscribe selector={({ values }) => values.reason === 'other'}>
          {(required) => (
            <form.AppField name='message'>
              {(field) => (
                <field.TextareaField
                  label='Message to the vendor'
                  required={required}
                  maxLength={MESSAGE_MAX}
                  showCount
                  rows={3}
                  placeholder='For example: please send a sharp photo of the price on the pack'
                />
              )}
            </form.AppField>
          )}
        </form.Subscribe>
      </fieldset>
      <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
        <Button type='submit' variant='destructive' loading={reject.isPending}>
          {reject.isPending ? 'Rejecting…' : 'Reject request'}
        </Button>
        <Button type='button' variant='outline' disabled={reject.isPending} onClick={onBack}>
          Back
        </Button>
      </div>
    </form>
  );
}
