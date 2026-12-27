'use client';

import { useSelector } from '@tanstack/react-form';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import { useProductForm } from '../hooks/use-product-form';
import { AnswerField } from './answer-field';
import { FormSection } from './form-section';
import { TaxClassField } from './tax-class-field';

/** What the category asks about the whole product, and its tax class. */
export function AttributesSection({
  asked,
  locked,
  onAddTaxClass
}: {
  asked: Attribute[];
  locked: boolean;
  /** Missing when the person may not add one. */
  onAddTaxClass?: () => void;
}) {
  const form = useProductForm();
  const hasCategory = useSelector(form.store, ({ values }) => values.category !== '');
  return (
    <FormSection
      title='Attributes and tax'
      text={
        hasCategory
          ? 'Asked because of the category.'
          : 'Pick a category first, it decides what is asked here.'
      }
    >
      <div className='grid items-start gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3'>
        {asked.map((attribute) => (
          <form.AppField key={attribute.id} name={`answers.${attribute.id}`}>
            {() => <AnswerField attribute={attribute} disabled={locked} />}
          </form.AppField>
        ))}
        <form.AppField name='taxClass'>
          {() => <TaxClassField disabled={locked} onAdd={onAddTaxClass} />}
        </form.AppField>
      </div>
    </FormSection>
  );
}
