'use client';

import { useSelector } from '@tanstack/react-form';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { useSupplierForm } from '../hooks/use-supplier-form';
import { gstinFacts } from '../lib/gstin';

export function BusinessSection({ disabled }: { disabled: boolean }) {
  const form = useSupplierForm();
  const registered = useSelector(form.store, ({ values }) => values.registered === 'yes');
  const gstin = useSelector(form.store, ({ values }) => values.gstin);
  return (
    <InfoCard title='Business'>
      <div className='flex flex-col gap-5'>
        <div className='grid gap-4 sm:grid-cols-2'>
          <form.AppField name='name'>
            {(field) => (
              <field.TextField
                label='Name'
                required
                autoComplete='off'
                maxLength={80}
                disabled={disabled}
                placeholder='e.g. Metro Wholesale'
                description='As your staff call it'
              />
            )}
          </form.AppField>
          <form.AppField name='legalName'>
            {(field) => (
              <field.TextField
                label='Name on the invoice'
                autoComplete='off'
                maxLength={120}
                disabled={disabled}
                description='Empty: the same name'
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name='registered'>
          {() => (
            <ChoiceCardsField
              legend='Registered for GST'
              disabled={disabled}
              className='sm:grid-cols-2'
              options={[
                { value: 'yes', title: 'Yes', hint: 'Has a GSTIN' },
                { value: 'no', title: 'No', hint: 'For example a farmer. No GST on the orders' }
              ]}
            />
          )}
        </form.AppField>
        {registered && (
          <form.AppField name='gstin'>
            {(field) => (
              <field.TextField
                label='GSTIN'
                required
                autoComplete='off'
                autoCapitalize='characters'
                maxLength={20}
                disabled={disabled}
                className='uppercase placeholder:normal-case sm:max-w-sm'
                placeholder='29ABCDE1234F1Z5'
                description={gstinFacts(gstin) ?? '15 letters and numbers'}
              />
            )}
          </form.AppField>
        )}
      </div>
    </InfoCard>
  );
}
