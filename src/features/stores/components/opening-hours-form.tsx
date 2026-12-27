'use client';

import { useEffect, useRef, useState } from 'react';
import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { Button, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAppForm } from '@/lib/form';
import { useSaveOpeningHours } from '../api/use-save-opening-hours';
import { stopsNowText } from '../lib/timings-text';
import { hoursSchema, hoursToInput, WEEKDAYS, type HoursInput } from '../schemas/opening-hours';
import type { StoreTimings } from '../types';
import { ConfirmDialog } from './confirm-dialog';
import { OpeningHoursRow } from './opening-hours-row';

type Notice = { kind: 'conflict' } | { kind: 'problem'; text: string };

/** STR-W3.2 opening hours: one row per weekday, all seven saved together. */
export function OpeningHoursForm({
  storeId,
  hours,
  closures,
  takingOrders,
  onDirty,
  onSaved,
  onReload
}: {
  storeId: string;
  /** Null for a new store. */
  hours: StoreTimings['hours'];
  closures: StoreTimings['closures'];
  /** Right now; hours that end this ask first. */
  takingOrders: boolean;
  onDirty: (dirty: boolean) => void;
  onSaved: (timings: StoreTimings) => void;
  onReload: () => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const save = useSaveOpeningHours(storeId);
  const saving = save.isPending;
  const [defaultValues] = useState(() => hoursToInput(hours));
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Hours waiting for "Save and stop orders", with the text of the question. */
  const [toConfirm, setToConfirm] = useState<{ input: HoursInput; text: string } | null>(null);

  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: hoursSchema },
    onSubmitInvalid: () =>
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      ),
    onSubmit: async ({ value }) => {
      const question = takingOrders ? stopsNowText(value.days, closures) : null;
      if (question) setToConfirm({ input: value, text: question });
      else await send(value);
    }
  });
  const changed = useSelector(form.store, (state) => !state.isDefaultValue);
  useEffect(() => onDirty(changed), [changed, onDirty]);

  async function send(input: HoursInput) {
    setNotice(null);
    try {
      const saved = await save.mutateAsync({ input, version: hours?.version ?? null });
      toast.success('Hours saved');
      onSaved(saved);
    } catch (error) {
      setToConfirm(null);
      if (error instanceof ApiError) {
        if (error.code === 'TIMINGS_VERSION_CONFLICT') return setNotice({ kind: 'conflict' });
        const text = Object.values(error.fieldErrors)[0]?.[0];
        if (text) return setNotice({ kind: 'problem', text });
      }
      // 403, 5xx...: toast with the request id, the form stays filled.
      void handleApiError(error, undefined, 'mutation');
    }
  }

  const copyMonday = () => {
    const monday = form.state.values.days[0]!;
    WEEKDAYS.forEach((_, i) => i > 0 && form.setFieldValue(`days[${i}]`, { ...monday }));
  };

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label='Opening hours'
        onSubmit={(event) => {
          event.preventDefault();
          setNotice(null);
          void form.handleSubmit();
        }}
      >
        <fieldset disabled={saving} className='flex min-w-0 flex-col gap-3'>
          <div>
            <Button type='button' variant='outline' size='sm' onClick={copyMonday}>
              Copy Monday to all days
            </Button>
          </div>
          <div className='divide-y border-y'>
            {WEEKDAYS.map((name, i) => (
              <form.Field key={name} name={`days[${i}]`}>
                {(field) => (
                  <OpeningHoursRow
                    name={name}
                    day={field.state.value}
                    error={firstMessage(field.state.meta.errors)}
                    disabled={saving}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
            ))}
          </div>

          <form.Field name='days'>
            {(field) => {
              const error = firstMessage(field.state.meta.errors);
              return error ? <AuthBanner tone='error'>{error}</AuthBanner> : null;
            }}
          </form.Field>
          {notice?.kind === 'problem' && <AuthBanner tone='error'>{notice.text}</AuthBanner>}
          {notice?.kind === 'conflict' && (
            <AuthBanner tone='error'>
              <p>
                These hours were updated by someone else.{' '}
                <button
                  type='button'
                  className='font-medium underline'
                  onClick={() => void onReload()}
                >
                  Reload
                </button>
              </p>
            </AuthBanner>
          )}

          <div className='flex flex-wrap gap-2'>
            <Button type='submit' loading={saving} disabled={!changed} className='max-sm:flex-1'>
              {saving ? 'Saving…' : 'Save hours'}
            </Button>
            {changed && (
              <Button
                type='button'
                variant='outline'
                onClick={() => {
                  setNotice(null);
                  form.reset();
                }}
              >
                Discard
              </Button>
            )}
          </div>
        </fieldset>
      </form>

      <ConfirmDialog
        open={toConfirm !== null}
        title='Stop orders for today?'
        confirmLabel='Save and stop orders'
        destructive
        saving={saving}
        onConfirm={() => toConfirm && void send(toConfirm.input)}
        onCancel={() => setToConfirm(null)}
      >
        {toConfirm?.text}
      </ConfirmDialog>
    </>
  );
}

/** Validators give issues with a message. */
function firstMessage(errors: unknown[]): string | undefined {
  const error = errors.find((e) => typeof e === 'object' && e !== null && 'message' in e);
  return error ? String((error as { message: unknown }).message) : undefined;
}
