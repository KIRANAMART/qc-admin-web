'use client';

import { useSelector } from '@tanstack/react-form';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { useSupplierForm } from '../hooks/use-supplier-form';
import { SELLS_LABELS, SUPPLY_GROUPS } from '../lib/supplier-text';

/** What it sells decides which licences are asked for. */
export function SellsSection({ disabled }: { disabled: boolean }) {
  const form = useSupplierForm();
  const sells = useSelector(form.store, ({ values }) => values.sells);
  return (
    <InfoCard title='What it sells'>
      <div className='flex flex-col gap-5'>
        <form.AppField name='sells' mode='array'>
          {(field) => (
            <field.CheckboxGroupField
              label='Sells'
              required
              description='Decides which licences are needed'
              className='sm:flex-row sm:gap-8 [&>*]:w-auto'
              options={SUPPLY_GROUPS.map((value) => ({
                value,
                label: SELLS_LABELS[value],
                disabled
              }))}
            />
          )}
        </form.AppField>
        {sells.includes('food') && (
          <div className='grid gap-4 sm:grid-cols-2'>
            <form.AppField name='fssaiNumber'>
              {(field) => (
                <field.TextField
                  label='FSSAI licence number'
                  required
                  inputMode='numeric'
                  autoComplete='off'
                  maxLength={18}
                  disabled={disabled}
                  description='14 numbers'
                />
              )}
            </form.AppField>
            <form.AppField name='fssaiUntil'>
              {(field) => (
                <field.TextField
                  label='FSSAI valid until'
                  required
                  type='date'
                  disabled={disabled}
                />
              )}
            </form.AppField>
          </div>
        )}
        {sells.includes('medicines') && (
          <div className='grid gap-4 sm:grid-cols-2'>
            <form.AppField name='drugNumber'>
              {(field) => (
                <field.TextField
                  label='Drug licence number'
                  required
                  autoComplete='off'
                  maxLength={60}
                  disabled={disabled}
                  description='Wholesale licence, forms 20B and 21B'
                />
              )}
            </form.AppField>
            <form.AppField name='drugUntil'>
              {(field) => (
                <field.TextField
                  label='Drug licence valid until'
                  required
                  type='date'
                  disabled={disabled}
                />
              )}
            </form.AppField>
          </div>
        )}
      </div>
    </InfoCard>
  );
}
