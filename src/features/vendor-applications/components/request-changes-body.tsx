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
import { Icons } from '@/components/icons';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useAppForm } from '@/lib/form';
import { useRequestChanges } from '../api/use-request-changes';
import { itemsToChange, possibleChangeItems } from '../lib/application';
import { focusFirstError } from '../lib/focus-first-error';
import { CHANGE_ITEM_LABELS, CHANGE_REASON_LABELS, toOptions } from '../lib/labels';
import type { Problem } from '../lib/problems';
import {
  emptyChange,
  MESSAGE_MAX,
  requestChangesSchema,
  type RequestChangesInput
} from '../schemas/request-changes';
import type { ChangeItem } from '../types';
import type { DecisionBodyProps } from './decision-dialog';

const REASONS = toOptions(CHANGE_REASON_LABELS);

/**
 * "Request changes?": a reason per item. Starts with the files marked Needs change, which can't be
 * left out; other files and typed details can be added.
 */
export function RequestChangesBody({
  application,
  onSaving,
  onDone,
  onProblem
}: DecisionBodyProps) {
  const request = useRequestChanges(application);
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const saving = request.isPending;

  const [marked] = useState(() => itemsToChange(application));
  const [defaultValues] = useState<RequestChangesInput>(() => ({
    changes: marked.length > 0 ? marked.map((item) => emptyChange(item)) : [emptyChange()]
  }));
  const possible = possibleChangeItems(application);

  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: requestChangesSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      setProblem(null);
      onSaving(true);
      try {
        await request.mutateAsync(value);
        toast.success('Request sent to the vendor');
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
      aria-label='Request changes'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Request changes?</DialogTitle>
        <DialogDescription>
          Goes to {application.owner.name ?? 'the owner'} by SMS and email. The files marked OK stay
          OK.
        </DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className='my-4 flex min-w-0 flex-col gap-4'>
        {problem && (
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        )}
        <form.Field name='changes' mode='array'>
          {(list) => {
            const items = list.state.value.map((change) => change.item);
            return (
              <>
                {items.map((item, index) => {
                  const fixed = index < marked.length;
                  const title = CHANGE_ITEM_LABELS[item as ChangeItem] ?? 'Something else';
                  return (
                    <section
                      // Rows are only added at the end; a removed one takes its values with it.
                      key={index}
                      aria-label={title}
                      className='rounded-lg border p-3'
                    >
                      <FieldGroup>
                        <div className='flex min-h-7 items-center justify-between gap-2'>
                          <h3 className='text-sm font-semibold'>{title}</h3>
                          {!fixed && items.length > 1 && (
                            <Button
                              type='button'
                              variant='ghost'
                              size='sm'
                              aria-label={`Remove ${title}`}
                              onClick={() => list.removeValue(index)}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                        {!fixed && (
                          <form.AppField
                            name={`changes[${index}].item`}
                            children={(field) => (
                              <field.SelectField
                                label='What must change'
                                required
                                placeholder='Pick a file or a detail'
                                // Each item can be asked once.
                                options={possible
                                  .filter((value) => value === item || !items.includes(value))
                                  .map((value) => ({ value, label: CHANGE_ITEM_LABELS[value] }))}
                                disabled={saving}
                              />
                            )}
                          />
                        )}
                        <form.AppField
                          name={`changes[${index}].reason`}
                          children={(field) => (
                            <field.SelectField
                              label='Reason'
                              required
                              placeholder='Pick a reason'
                              options={REASONS}
                              disabled={saving}
                            />
                          )}
                        />
                        <form.Subscribe
                          selector={(state) => state.values.changes[index]?.reason === 'other'}
                        >
                          {(required) => (
                            <form.AppField
                              name={`changes[${index}].message`}
                              children={(field) => (
                                <field.TextareaField
                                  label={
                                    required ? 'Message to vendor' : 'Message to vendor (optional)'
                                  }
                                  required={required}
                                  maxLength={MESSAGE_MAX}
                                  showCount
                                  rows={2}
                                  placeholder='What should they fix?'
                                />
                              )}
                            />
                          )}
                        </form.Subscribe>
                      </FieldGroup>
                    </section>
                  );
                })}
                {items.length < possible.length && (
                  <div>
                    <Button
                      type='button'
                      variant='link'
                      className='px-0'
                      onClick={() => list.pushValue(emptyChange())}
                    >
                      <Icons.add aria-hidden='true' />
                      Ask to change something else
                    </Button>
                  </div>
                )}
              </>
            );
          }}
        </form.Field>
      </fieldset>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={saving} onClick={onDone}>
          Cancel
        </Button>
        <Button type='submit' loading={saving}>
          {saving ? 'Sending…' : 'Send request'}
        </Button>
      </DialogFooter>
    </form>
  );
}
