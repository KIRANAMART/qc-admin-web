'use client';

import { useQueryClient } from '@tanstack/react-query';
import { revalidateLogic } from '@tanstack/react-form';
import { useState } from 'react';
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
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAppForm } from '@/lib/form';
import { storeKeys } from '../api/keys';
import { useAddClosure } from '../api/use-add-closure';
import { useUpdateClosure } from '../api/use-update-closure';
import { againText, daysText } from '../lib/timings-text';
import { nextOpening } from '../lib/week';
import {
  addDays,
  closureSchema,
  closureToInput,
  MAX_DAYS_AHEAD,
  overlappingClosure,
  toClosureBody,
  toDay,
  type ClosureBody,
  type ClosureInput
} from '../schemas/closure';
import { hoursToInput } from '../schemas/opening-hours';
import type { StoreClosure, StoreTimings } from '../types';

interface Problem {
  message: string;
  requestId?: string;
}

/** Add and edit share this form. A closure that stops the orders of today asks once more. */
export function ClosureDialog({
  storeId,
  timings,
  closure,
  onClose
}: {
  storeId: string;
  timings: StoreTimings;
  /** Null adds a new one. */
  closure: StoreClosure | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const add = useAddClosure(storeId);
  const update = useUpdateClosure(storeId);
  const saving = add.isPending || update.isPending;
  const [problem, setProblem] = useState<Problem | null>(null);
  /** The second step, "Close today?". */
  const [toConfirm, setToConfirm] = useState<ClosureBody | null>(null);
  const [triedToSave, setTriedToSave] = useState(false);
  const [defaultValues] = useState(() => closureToInput(closure));
  const [schema] = useState(() => closureSchema(closure?.starts_on));
  const others = timings.closures.filter(({ id }) => id !== closure?.id);

  const clashOf = (input: ClosureInput) => {
    const body = toClosureBody(input);
    return body && overlappingClosure(body, others);
  };

  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmit: async ({ value }) => {
      const body = toClosureBody(value);
      if (!body || clashOf(value)) return;
      const startsNow = body.starts_on <= todayInIst();
      if (startsNow && timings.now?.taking_orders) setToConfirm(body);
      else await send(body);
    }
  });

  async function send(body: ClosureBody) {
    try {
      if (closure) await update.mutateAsync({ closure, body });
      else await add.mutateAsync(body);
      toast.success(closure ? 'Closure saved' : `${body.name} added`);
      onClose();
    } catch (error) {
      setToConfirm(null);
      if (!(error instanceof ApiError))
        return setProblem({ message: "Couldn't save the closure." });
      // Renews the session or signs out, like every other write.
      if (error.status === 401) return void handleApiError(error, undefined, 'mutation');
      // Someone changed or removed it, or took the last place: show the new list behind the dialog.
      if (error.status === 404 || error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: storeKeys.timings(storeId) });
      }
      const message =
        Object.values(error.fieldErrors)[0]?.[0] ??
        (error.status === 404
          ? 'This closure was removed by someone else.'
          : error.isRetryable
            ? "Couldn't save the closure."
            : error.message);
      setProblem({ message, requestId: error.requestId });
    }
  }

  const today = todayInIst();
  const isOutside = (date: Date) =>
    toDay(date) < today || toDay(date) > addDays(today, MAX_DAYS_AHEAD);

  if (toConfirm) {
    const days = timings.hours ? hoursToInput(timings.hours).days : [];
    const closed = [...others, toConfirm];
    return (
      <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close today?</DialogTitle>
            <DialogDescription>
              This closure starts today, so new orders stop now. Orders in progress will still be
              delivered. {days.length > 0 && againText(nextOpening(days, closed))}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={saving}
              onClick={() => setToConfirm(null)}
            >
              Back
            </Button>
            <Button
              type='button'
              variant='destructive'
              loading={saving}
              onClick={() => void send(toConfirm)}
            >
              Close today
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const title = closure ? `Edit ${closure.name}` : 'Add closure';
  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <form
          noValidate
          aria-label={title}
          onSubmit={(event) => {
            event.preventDefault();
            setProblem(null);
            setTriedToSave(true);
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Whole days when this store takes no orders.</DialogDescription>
          </DialogHeader>
          <fieldset disabled={saving} className='my-4 min-w-0'>
            <FieldGroup>
              <form.Subscribe selector={(state) => state.values.name.trim()}>
                {(name) => (
                  <form.AppField
                    name='name'
                    children={(field) => (
                      <field.TextField
                        label='Name'
                        required
                        autoComplete='off'
                        maxLength={40}
                        placeholder='e.g. Diwali'
                        description={`Customers see: Closed for ${name || '...'}`}
                      />
                    )}
                  />
                )}
              </form.Subscribe>
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='startsOn'
                  listeners={{
                    // Most closures are one day long.
                    onChange: ({ value }) => {
                      const last = form.state.values.endsOn;
                      if (value && (!last || last < value)) form.setFieldValue('endsOn', value);
                    }
                  }}
                  children={(field) => (
                    <field.DatePickerField label='First day' required disabledDates={isOutside} />
                  )}
                />
                <form.AppField
                  name='endsOn'
                  children={(field) => (
                    <field.DatePickerField
                      label='Last day'
                      required
                      disabledDates={isOutside}
                      description='Same day for one day'
                    />
                  )}
                />
              </div>
              <form.Subscribe selector={(state) => state.values}>
                {(values) => {
                  const clash = triedToSave && clashOf(values);
                  return (
                    clash && (
                      <AuthBanner tone='error'>
                        These days overlap {clash.name}, {daysText(clash)}. Change the days, or edit
                        that closure.
                      </AuthBanner>
                    )
                  );
                }}
              </form.Subscribe>
              {problem && (
                <AuthBanner tone='error' requestId={problem.requestId}>
                  {problem.message}
                </AuthBanner>
              )}
            </FieldGroup>
          </fieldset>
          <DialogFooter>
            <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button type='submit' loading={saving}>
              {saving ? 'Saving…' : closure ? 'Save closure' : 'Add closure'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
