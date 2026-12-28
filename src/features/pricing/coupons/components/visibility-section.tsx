'use client';

import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { Switch } from '@/components/ui/switch';
import { useCouponForm } from '../hooks/use-coupon-form';
import { MAX_STAFF_NOTE } from '../schemas/coupon';

export function VisibilitySection({ disabled }: { disabled: boolean }) {
  const form = useCouponForm();
  return (
    <InfoCard title='Who sees it'>
      <div className='flex flex-col gap-5'>
        <form.AppField name='listed'>
          {(field) => (
            <div className='flex items-start justify-between gap-4'>
              <div className='flex flex-col gap-1'>
                <span id='listed-label' className='text-sm font-medium'>
                  Show in the coupon list of the cart
                </span>
                <span id='listed-help' className='text-muted-foreground text-sm'>
                  On: customers here find it by themselves. Off: only people who know the code can
                  use it.
                </span>
              </div>
              <Switch
                aria-labelledby='listed-label'
                aria-describedby='listed-help'
                checked={field.state.value}
                disabled={disabled}
                onCheckedChange={field.handleChange}
              />
            </div>
          )}
        </form.AppField>
        <form.AppField name='staffNote'>
          {(field) => (
            <field.TextField
              label='Note for staff'
              autoComplete='off'
              maxLength={MAX_STAFF_NOTE}
              disabled={disabled}
              placeholder='e.g. Say sorry for late orders'
              description='Customers never see it'
            />
          )}
        </form.AppField>
      </div>
    </InfoCard>
  );
}
