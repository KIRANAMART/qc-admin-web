'use client';

import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { useCouponForm } from '../hooks/use-coupon-form';

/** How often it can be used. Both boxes may stay empty. */
export function LimitsSection({ disabled }: { disabled: boolean }) {
  const form = useCouponForm();
  return (
    <InfoCard title='How often'>
      <div className='grid gap-4 sm:grid-cols-2'>
        <form.AppField name='totalLimit'>
          {(field) => (
            <field.TextField
              label='Orders in total'
              inputMode='numeric'
              autoComplete='off'
              maxLength={9}
              disabled={disabled}
              placeholder='e.g. 5000'
              description='All customers together. Empty: no limit'
            />
          )}
        </form.AppField>
        <form.AppField name='perCustomer'>
          {(field) => (
            <field.TextField
              label='Orders for each customer'
              inputMode='numeric'
              autoComplete='off'
              maxLength={2}
              disabled={disabled}
              description='Empty: no limit'
            />
          )}
        </form.AppField>
      </div>
    </InfoCard>
  );
}
