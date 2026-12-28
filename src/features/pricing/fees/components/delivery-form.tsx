'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRef } from 'react';
import { Button } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { wholeRupees } from '../../settings/lib/text';
import type { DeliveryFees } from '../../types';
import { useSaveDeliveryFees } from '../api/use-save-delivery-fees';
import { useDirtyRef } from '../hooks/use-dirty-ref';
import { useFeeEditor } from '../hooks/use-fee-editor';
import { deliveryLines, deliveryText, risingStep } from '../lib/fees-text';
import { placeName } from '../lib/places';
import { deliverySchema, deliveryToInput, MAX_STEPS, readDelivery } from '../schemas/delivery-fees';
import { AmountBox } from './amount-box';
import { DeliverySteps } from './delivery-steps';
import { ExampleBill } from './example-bill';
import { FeeFormShell, type FeeFormProps } from './fee-form-shell';

/** PRC-W2.1: the delivery fee in steps by item total. */
export function DeliveryForm({ onReload, dirtyRef, ...around }: FeeFormProps) {
  const { place } = around;
  const formRef = useRef<HTMLFormElement>(null);
  const editor = useFeeEditor<DeliveryFees>({
    place,
    kind: 'delivery',
    source: place.delivery,
    save: useSaveDeliveryFees(),
    reload: async () => (await onReload())?.delivery ?? null
  });
  const { fees } = editor.saved;
  const form = useAppForm({
    defaultValues: deliveryToInput(fees),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: deliverySchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => {
      const next = readDelivery(value);
      if (next) editor.ask(next);
    }
  });
  const input = useSelector(form.store, (state) => state.values);
  const tried = useSelector(form.store, (state) => state.submissionAttempts > 0);
  const typed = readDelivery(input);
  const dirty = JSON.stringify(input) !== JSON.stringify(deliveryToInput(fees));
  useDirtyRef(dirtyRef, () => dirty);

  const locked = !editor.editing || editor.saving;
  const rising = editor.editing && typed ? risingStep(typed) : null;
  return (
    <FeeFormShell
      {...around}
      formRef={formRef}
      kind='delivery'
      editor={editor}
      dirty={dirty}
      changed={dirty ? 'the delivery fee' : null}
      wrong={tried ? (deliverySchema.safeParse(input).error?.issues.length ?? 0) : 0}
      linesTo={(next) => deliveryLines(fees, next)}
      textOf={deliveryText}
      exampleOf={() => null}
      onSubmit={() => void form.handleSubmit()}
      onDiscard={() => {
        editor.stop();
        form.reset();
      }}
      onSaved={(next) => form.reset(deliveryToInput(next))}
      warning={
        rising && (
          <AuthBanner tone='warning'>
            <p>
              <strong>Bigger orders pay a higher fee here.</strong> From{' '}
              {wholeRupees(rising.from.from_paise)} the fee goes up from{' '}
              {wholeRupees(rising.before.fee_paise)} to {wholeRupees(rising.from.fee_paise)}. You
              can still save it.
            </p>
          </AuthBanner>
        )
      }
      fields={
        <InfoCard title='Delivery fee'>
          <div className='flex flex-col gap-4'>
            <p className='text-muted-foreground text-sm'>
              The fee depends on the item total: what the items cost after price cuts, before any
              coupon.
            </p>
            <form.Field name='steps' mode='array'>
              {(steps) => (
                <>
                  <DeliverySteps
                    input={input}
                    disabled={locked}
                    onRemove={(i) => void steps.removeValue(i)}
                    fromField={(i) => (
                      <form.AppField name={`steps[${i}].from`}>
                        {() => (
                          <AmountBox
                            label={`Step ${i + 1}, order from`}
                            disabled={locked || i === 0}
                          />
                        )}
                      </form.AppField>
                    )}
                    feeField={(i) => (
                      <form.AppField name={`steps[${i}].fee`}>
                        {() => <AmountBox label={`Step ${i + 1}, fee`} disabled={locked} />}
                      </form.AppField>
                    )}
                  />
                  {editor.editing && (
                    <div className='flex flex-wrap items-center gap-3'>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        disabled={locked || input.steps.length >= MAX_STEPS}
                        onClick={() => steps.pushValue({ from: '', fee: '' })}
                      >
                        + Add a step
                      </Button>
                      {input.steps.length >= MAX_STEPS && (
                        <span className='text-muted-foreground text-xs'>
                          {MAX_STEPS} steps are the most.
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
            </form.Field>
            <div className='border-t pt-4 md:max-w-64'>
              <form.AppField name='freeFrom'>
                {(field) => (
                  <field.TextField
                    label='Free delivery from, ₹'
                    inputMode='numeric'
                    autoComplete='off'
                    maxLength={6}
                    disabled={locked}
                    placeholder='No free delivery'
                    description='Empty means: never free'
                  />
                )}
              </form.AppField>
            </div>
          </div>
        </InfoCard>
      }
      bill={
        <ExampleBill
          place={placeName(place)}
          gstPercent={place.gst_percent}
          start={15_000}
          saved={{ delivery: fees, charges: place.charges.fees }}
          typed={typed && { delivery: typed, charges: place.charges.fees }}
          waiting='The example comes back when the steps are correct.'
        />
      }
    />
  );
}
