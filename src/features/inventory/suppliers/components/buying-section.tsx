'use client';

import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { SelectField } from '../../shared/components/select-field';
import { useSupplierForm } from '../hooks/use-supplier-form';
import { PAYMENT_DAYS, paymentText } from '../lib/supplier-text';

export function BuyingSection({
  cities,
  otherCities,
  disabled
}: {
  /** The ones this person may choose. */
  cities: { id: string; name: string }[];
  /** Names of cities somebody else added; they stay. */
  otherCities: string[];
  disabled: boolean;
}) {
  const form = useSupplierForm();
  return (
    <InfoCard title='Buying'>
      <div className='flex flex-col gap-5'>
        <div className='grid gap-4 sm:grid-cols-3'>
          <form.AppField name='paymentDays'>
            {() => (
              <SelectField
                label='We pay after'
                required
                disabled={disabled}
                description='Printed on the order'
                options={PAYMENT_DAYS.map((days) => ({
                  value: String(days),
                  label: paymentText(days)
                }))}
              />
            )}
          </form.AppField>
          <form.AppField name='leadDays'>
            {(field) => (
              <field.TextField
                label='Days until delivery'
                required
                inputMode='numeric'
                autoComplete='off'
                maxLength={2}
                disabled={disabled}
                description='Fills in the delivery date of an order'
              />
            )}
          </form.AppField>
          <form.AppField name='minOrder'>
            {(field) => (
              <field.TextField
                label='Smallest order'
                inputMode='decimal'
                autoComplete='off'
                maxLength={12}
                disabled={disabled}
                placeholder='No minimum'
                description='In rupees without GST, only a warning'
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name='cityIds' mode='array'>
          {(field) => (
            <field.CheckboxGroupField
              label='Delivers to'
              required
              description={
                otherCities.length > 0
                  ? `Only stores in these cities can order here. It also delivers to ${otherCities.join(', ')}.`
                  : 'Only stores in these cities can order here'
              }
              className='grid gap-3 sm:grid-cols-3'
              options={cities.map(({ id, name }) => ({ value: id, label: name, disabled }))}
            />
          )}
        </form.AppField>
      </div>
    </InfoCard>
  );
}
