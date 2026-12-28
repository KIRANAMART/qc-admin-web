'use client';

import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { useSupplierForm } from '../hooks/use-supplier-form';

export function ContactSection({ disabled }: { disabled: boolean }) {
  const form = useSupplierForm();
  return (
    <InfoCard title='Contact'>
      <div className='grid gap-4 sm:grid-cols-2'>
        <form.AppField name='contactName'>
          {(field) => (
            <field.TextField
              label='Contact person'
              required
              autoComplete='off'
              maxLength={80}
              disabled={disabled}
            />
          )}
        </form.AppField>
        <form.AppField name='mobile'>
          {(field) => (
            <field.TextField
              label='Mobile'
              required
              type='tel'
              inputMode='numeric'
              autoComplete='off'
              maxLength={12}
              disabled={disabled}
              description='10 numbers'
            />
          )}
        </form.AppField>
        <form.AppField name='email'>
          {(field) => (
            <field.TextField
              label='Email for orders'
              type='email'
              autoComplete='off'
              maxLength={254}
              disabled={disabled}
              description='Empty: you send the order yourself'
            />
          )}
        </form.AppField>
        <form.AppField name='address'>
          {(field) => (
            <field.TextField
              label='Address'
              autoComplete='off'
              maxLength={200}
              disabled={disabled}
              description='Printed on the order'
            />
          )}
        </form.AppField>
        <form.AppField name='cityName'>
          {(field) => (
            <field.TextField label='City' autoComplete='off' maxLength={80} disabled={disabled} />
          )}
        </form.AppField>
        <form.AppField name='pincode'>
          {(field) => (
            <field.TextField
              label='Pincode'
              inputMode='numeric'
              autoComplete='off'
              maxLength={7}
              disabled={disabled}
            />
          )}
        </form.AppField>
      </div>
    </InfoCard>
  );
}
