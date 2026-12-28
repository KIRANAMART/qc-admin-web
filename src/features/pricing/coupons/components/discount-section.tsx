'use client';

import { useSelector } from '@tanstack/react-form';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import {
  ChoiceCardsField,
  type Choice
} from '@/features/catalog-masters/shared/components/choice-cards-field';
import { useCouponForm } from '../hooks/use-coupon-form';
import { MAX_CODE } from '../schemas/coupon';
import type { CouponInput } from '../schemas/coupon';

const TYPES: Choice<CouponInput['type']>[] = [
  { value: 'flat', title: 'Fixed amount', hint: 'For example ₹50 off' },
  { value: 'percent', title: 'Percentage', hint: 'For example 20% off, up to a maximum' }
];

const amount = { inputMode: 'numeric', autoComplete: 'off', maxLength: 6, required: true } as const;

/** Code and discount. All of it is locked after the first use. */
export function DiscountSection({ disabled, used }: { disabled: boolean; used: boolean }) {
  const form = useCouponForm();
  const type = useSelector(form.store, (state) => state.values.type);
  const isFlat = type === 'flat';
  return (
    <InfoCard title='Code and discount'>
      <div className='flex flex-col gap-5'>
        <form.AppField name='code'>
          {(field) => (
            <field.TextField
              label='Code'
              required
              disabled={disabled}
              autoComplete='off'
              autoCapitalize='characters'
              spellCheck={false}
              maxLength={MAX_CODE}
              placeholder='e.g. SAVE50'
              className='uppercase placeholder:normal-case'
              description={
                used
                  ? 'Locked, customers have used it'
                  : "4 to 15 letters and numbers. Capitals don't matter for customers"
              }
            />
          )}
        </form.AppField>
        <form.AppField name='type'>
          {() => (
            <ChoiceCardsField
              legend='Discount'
              options={TYPES}
              disabled={disabled}
              className='sm:grid-cols-2'
            />
          )}
        </form.AppField>
        <div className={isFlat ? 'grid gap-4 sm:grid-cols-2' : 'grid gap-4 sm:grid-cols-3'}>
          {isFlat ? (
            <form.AppField name='amount'>
              {(field) => (
                <field.TextField
                  {...amount}
                  label='Amount off, ₹'
                  disabled={disabled}
                  placeholder='e.g. 50'
                  description='Whole rupees'
                />
              )}
            </form.AppField>
          ) : (
            <>
              <form.AppField name='percent'>
                {(field) => (
                  <field.TextField
                    {...amount}
                    label='Percent off'
                    disabled={disabled}
                    placeholder='e.g. 20'
                    description='1 to 90'
                  />
                )}
              </form.AppField>
              <form.AppField name='maxDiscount'>
                {(field) => (
                  <field.TextField
                    {...amount}
                    label='At most, ₹'
                    disabled={disabled}
                    placeholder='e.g. 100'
                    description='Largest discount for one order'
                  />
                )}
              </form.AppField>
            </>
          )}
          <form.AppField name='minOrder'>
            {(field) => (
              <field.TextField
                {...amount}
                label='From an item total of, ₹'
                disabled={disabled}
                placeholder='e.g. 299'
                description={isFlat ? 'Before the coupon and without fees' : 'Without fees'}
              />
            )}
          </form.AppField>
        </div>
      </div>
    </InfoCard>
  );
}
