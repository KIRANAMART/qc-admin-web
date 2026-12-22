'use client';

import { useState } from 'react';
import { revalidateLogic } from '@tanstack/react-form';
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
import { useCloseStore } from '../api/use-close-store';
import { useStore } from '../api/use-store';
import {
  closeStoreSchema,
  NOTE_MAX,
  REASON_OPTIONS,
  type CloseStoreInput
} from '../schemas/close-store';
import type { SwitchBodyProps, SwitchProblem } from './store-switch-dialog';

const empty: CloseStoreInput = { reason: '', note: '' };

/** "Close Indiranagar?": a reason, and a note when the reason is Other. */
export function CloseStoreBody({ store, onSaving, onDone, onProblem }: SwitchBodyProps) {
  const close = useCloseStore(store.id);
  // A list row doesn't know if this is the last open store; the store page has it cached already.
  const isLastOpen = useStore(store.id).data?.last_open_in_live_city ?? false;
  const [problem, setProblem] = useState<SwitchProblem | null>(null);
  const saving = close.isPending;

  const form = useAppForm({
    defaultValues: empty,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: closeStoreSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await close.mutateAsync(value);
        toast.success(`${store.name} is closed`);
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
      noValidate
      aria-label={`Close ${store.name}`}
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Close {store.name}?</DialogTitle>
        <DialogDescription>
          New orders from this area stop at once. Orders in progress will still be packed and
          delivered.
        </DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 min-w-0'>
        <FieldGroup>
          {isLastOpen && (
            <AuthBanner tone='warning'>
              This is the last open store in {store.city.name}. Nobody in the city can order until
              one opens.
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
                options={REASON_OPTIONS}
                disabled={saving}
              />
            )}
          />
          <form.Subscribe selector={(state) => state.values.reason === 'other'}>
            {(noteNeeded) => (
              <form.AppField
                name='note'
                children={(field) => (
                  <field.TextareaField
                    label={noteNeeded ? 'Note' : 'Note (optional)'}
                    required={noteNeeded}
                    maxLength={NOTE_MAX}
                    showCount
                    rows={2}
                    placeholder='What happened'
                    description='Staff only'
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
              {saving ? 'Closing…' : 'Close store'}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
