'use client';

import { useSelector } from '@tanstack/react-form';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useProductForm } from '../hooks/use-product-form';
import type { Asked } from '../lib/asked-attributes';
import { LABEL_ROLES } from '../lib/format';
import { isImported } from '../lib/gaps';
import type { LabelRole } from '../types';
import { FieldShell } from './field-shell';
import { FormSection } from './form-section';

/** What is printed on the pack. A shop on the internet has to show it, so staff copy it here. */
export function LabelSection({ asked, locked }: { asked: Asked; locked: boolean }) {
  const form = useProductForm();
  const label = useSelector(form.store, ({ values }) => values.label);
  const imported = useSelector(form.store, ({ values }) => isImported(values, asked));
  // A field with text stays visible when the category changes, so nothing is saved unseen.
  const showFood = (text: string) => asked.food || text.trim() !== '';
  const showImporter = (imported && label.role !== 'importer') || label.importer.trim() !== '';

  return (
    <FormSection
      title='Label details'
      text='Copy them from the pack. Online shops must show them for packed goods.'
    >
      <div className='grid items-start gap-x-6 gap-y-5 sm:grid-cols-2'>
        <form.AppField name='label.role'>
          {(field) => (
            <FieldShell
              label='Name on the label is the'
              description='Manufacturer, packer or importer'
            >
              {(control) => (
                <NativeSelect
                  {...control}
                  className='w-full'
                  value={field.state.value}
                  disabled={locked}
                  onChange={(e) => field.handleChange(e.target.value as LabelRole)}
                >
                  {Object.entries(LABEL_ROLES).map(([role, text]) => (
                    <NativeSelectOption key={role} value={role}>
                      {text}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </FieldShell>
          )}
        </form.AppField>
        <form.AppField name='label.care'>
          {(field) => (
            <field.TextField
              label='Customer care of the maker'
              required
              autoComplete='off'
              maxLength={200}
              placeholder='Phone or email'
              description='As on the label'
            />
          )}
        </form.AppField>
        <form.AppField name='label.maker'>
          {(field) => (
            <field.TextareaField
              label='Name and address'
              required
              rows={3}
              maxLength={300}
              placeholder='As on the label'
            />
          )}
        </form.AppField>
        {showImporter && (
          <form.AppField name='label.importer'>
            {(field) => (
              <field.TextareaField
                label='Importer, name and address'
                required={imported}
                rows={3}
                maxLength={300}
                placeholder='As on the label'
                description='For goods made outside India'
              />
            )}
          </form.AppField>
        )}
        {showFood(label.ingredients) && (
          <form.AppField name='label.ingredients'>
            {(field) => (
              <field.TextareaField
                label='Ingredients and allergens'
                required={asked.food}
                rows={3}
                maxLength={2000}
                placeholder='As on the label'
              />
            )}
          </form.AppField>
        )}
        {showFood(label.fssai) && (
          <form.AppField name='label.fssai'>
            {(field) => (
              <field.TextField
                label='FSSAI licence of the maker'
                required={asked.food}
                inputMode='numeric'
                autoComplete='off'
                maxLength={20}
                placeholder='14 digits'
                description='Shown to customers'
              />
            )}
          </form.AppField>
        )}
        {showFood(label.nutrition) && (
          <form.AppField name='label.nutrition'>
            {(field) => (
              <field.TextareaField
                label='Nutrition per 100 g or 100 ml'
                rows={3}
                maxLength={2000}
                placeholder='e.g. 58 kcal, protein 3 g'
                description='As on the label'
              />
            )}
          </form.AppField>
        )}
      </div>
    </FormSection>
  );
}
