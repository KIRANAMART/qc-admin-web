'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef } from 'react';
import { Card, CardContent } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatPaise } from '@/features/products/lib/money';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { SwitchRow } from '../../settings/components/switch-row';
import { EXAMPLE_TOTALS, exampleBill } from '../../settings/lib/example-bill';
import { changedLines, wholeRupees } from '../../settings/lib/text';
import type { ExtraCharges } from '../../types';
import { useSaveCharges } from '../api/use-save-charges';
import { useDirtyRef } from '../hooks/use-dirty-ref';
import { useFeeEditor } from '../hooks/use-fee-editor';
import { chargesLines, chargesText, smallCartAboveFree } from '../lib/fees-text';
import { placeName } from '../lib/places';
import { chargesSchema, chargesToInput, readCharges } from '../schemas/charges';
import { ExampleBill } from './example-bill';
import { FeeFormShell, type FeeFormProps } from './fee-form-shell';

const SMALL_ORDER = EXAMPLE_TOTALS[0];

/** PRC-W2.2: the fee for small orders and the one for packing. */
export function ChargesForm({ onReload, dirtyRef, ...around }: FeeFormProps) {
  const { place } = around;
  const formRef = useRef<HTMLFormElement>(null);
  const editor = useFeeEditor<ExtraCharges>({
    place,
    kind: 'charges',
    source: place.charges,
    save: useSaveCharges(),
    reload: async () => (await onReload())?.charges ?? null
  });
  const { fees } = editor.saved;
  const delivery = place.delivery.fees;
  const form = useAppForm({
    defaultValues: chargesToInput(fees),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: chargesSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => {
      const next = readCharges(value, fees);
      if (next) editor.ask(next);
    }
  });
  const input = useSelector(form.store, (state) => state.values);
  const tried = useSelector(form.store, (state) => state.submissionAttempts > 0);
  const typed = readCharges(input, fees);
  const dirty = JSON.stringify(input) !== JSON.stringify(chargesToInput(fees));
  useDirtyRef(dirtyRef, () => dirty);

  const locked = !editor.editing || editor.saving;
  const free = editor.editing && typed ? smallCartAboveFree(typed, delivery) : null;
  const changes = typed ? changedLines(chargesLines(fees, typed)).length : 0;
  const amount = { inputMode: 'numeric', autoComplete: 'off', maxLength: 5 } as const;
  return (
    <FeeFormShell
      {...around}
      formRef={formRef}
      kind='charges'
      editor={editor}
      dirty={dirty}
      changed={
        !dirty ? null : changes > 0 ? `${changes} ${changes === 1 ? 'fee' : 'fees'}` : 'the fees'
      }
      wrong={tried ? (chargesSchema.safeParse(input).error?.issues.length ?? 0) : 0}
      linesTo={(next) => chargesLines(fees, next)}
      textOf={chargesText}
      exampleOf={(next) => {
        const [now, before] = [next, fees].map(
          (one) => exampleBill(SMALL_ORDER, delivery, one).toPay
        ) as [number, number];
        return now === before
          ? null
          : `An order of ${wholeRupees(SMALL_ORDER)} pays ${formatPaise(now)} instead of ${formatPaise(before)}.`;
      }}
      onSubmit={() => void form.handleSubmit()}
      onDiscard={() => {
        editor.stop();
        form.reset();
      }}
      onSaved={(next) => form.reset(chargesToInput(next))}
      warning={
        free !== null &&
        typed && (
          <AuthBanner tone='warning'>
            <p>
              <strong>
                Free delivery starts at {wholeRupees(free)}, the small cart fee ends at{' '}
                {wholeRupees(typed.small_cart_below_paise)}.
              </strong>{' '}
              An order of {wholeRupees(free)} gets free delivery and still pays{' '}
              {wholeRupees(typed.small_cart_fee_paise)} for a small cart. You can still save it.
            </p>
          </AuthBanner>
        )
      }
      fields={
        <>
          <Card>
            <CardContent className='flex flex-col gap-3'>
              <form.AppField name='smallCartOn'>
                {() => <SwitchRow label='Small cart fee' disabled={locked} />}
              </form.AppField>
              <p className='text-muted-foreground text-sm'>
                An extra fee for very small orders. It is added to the delivery fee.
              </p>
              {input.smallCartOn && (
                <div className='grid gap-4 md:grid-cols-2'>
                  <form.AppField name='below'>
                    {(field) => (
                      <field.TextField
                        {...amount}
                        label='Orders below, ₹'
                        required
                        disabled={locked}
                        description='Item total, before a coupon'
                      />
                    )}
                  </form.AppField>
                  <form.AppField name='smallCartFee'>
                    {(field) => (
                      <field.TextField
                        {...amount}
                        label='Small cart fee, ₹'
                        required
                        disabled={locked}
                        description='With GST'
                      />
                    )}
                  </form.AppField>
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className='flex flex-col gap-3'>
              <form.AppField name='handlingOn'>
                {() => <SwitchRow label='Handling fee' disabled={locked} />}
              </form.AppField>
              <p className='text-muted-foreground text-sm'>
                For packing. The same amount on every order, also with free delivery.
              </p>
              {input.handlingOn && (
                <div className='grid gap-4 md:grid-cols-2'>
                  <form.AppField name='handlingFee'>
                    {(field) => (
                      <field.TextField
                        {...amount}
                        label='Handling fee, ₹'
                        required
                        disabled={locked}
                        description='With GST'
                      />
                    )}
                  </form.AppField>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      }
      bill={
        <ExampleBill
          place={placeName(place)}
          gstPercent={place.gst_percent}
          start={SMALL_ORDER}
          saved={{ delivery, charges: fees }}
          typed={typed && { delivery, charges: typed }}
          waiting='The example comes back when the amounts are correct.'
        />
      }
    />
  );
}
