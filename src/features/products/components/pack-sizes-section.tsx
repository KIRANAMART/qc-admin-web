'use client';

import { useSelector } from '@tanstack/react-form';
import type { CSSProperties } from 'react';
import { Button, FieldError } from '@kiranamart/ui-web';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import {
  ChoiceCardsField,
  type Choice
} from '@/features/catalog-masters/shared/components/choice-cards-field';
import { useDragOrder } from '@/features/catalog-masters/shared/hooks/use-drag-order';
import { useProductForm } from '../hooks/use-product-form';
import { focusField } from '../lib/focus-field';
import { MAX_PACK_SIZES, newPackSize } from '../schemas/product';
import type { SoldAs } from '../types';
import { FormSection } from './form-section';
import { PackSizeRow } from './pack-size-row';

const SOLD_AS: Choice<SoldAs>[] = [
  { value: 'packed', title: 'Packed', hint: 'Closed pack with a label and an MRP' },
  { value: 'loose', title: 'Loose', hint: 'Weighed or counted by the store' }
];

/** The rows customers pick from, with their price, codes and own answers like flavour. */
export function PackSizesSection({
  asked,
  medicine,
  isNew,
  locked
}: {
  asked: Attribute[];
  /** Never sold loose. */
  medicine: boolean;
  /** "Sold as" can't change after create. */
  isNew: boolean;
  locked: boolean;
}) {
  const form = useProductForm();
  const rows = useSelector(form.store, ({ values }) => values.packSizes);
  const loose = useSelector(form.store, ({ values }) => values.soldAs === 'loose');
  const order = useDragOrder({
    ids: rows.map(({ key }) => key),
    disabled: locked,
    onMove: (from, to) => void form.moveFieldValues('packSizes', from, to)
  });

  function add() {
    // The unit of the row above is nearly always right.
    const unit = rows.at(-1)?.unit ?? 'g';
    form.pushFieldValue('packSizes', { ...newPackSize(), unit });
    focusField(`packSizes[${rows.length}].size`);
  }
  function remove(index: number) {
    const { key } = rows[index]!;
    void form.removeFieldValue('packSizes', index);
    // Its images stay, shown for all sizes.
    if (form.state.values.images.some(({ packSizeKey }) => packSizeKey === key)) {
      form.setFieldValue('images', (images) =>
        images.map((one) => (one.packSizeKey === key ? { ...one, packSizeKey: null } : one))
      );
    }
  }

  const columns = [
    '1.75rem',
    'minmax(0,.62fr)',
    'minmax(0,.8fr)',
    ...asked.map(() => 'minmax(0,1.05fr)'),
    'minmax(0,.85fr)',
    'minmax(0,1.25fr)',
    ...(loose ? [] : ['minmax(0,1.3fr)']),
    'minmax(0,.95fr)',
    '2.25rem'
  ].join(' ');

  return (
    <FormSection
      title='Pack sizes'
      text='What a customer picks and pays for. The first one is shown first in the shop.'
    >
      {!medicine && (
        <form.AppField name='soldAs'>
          {() => (
            <ChoiceCardsField
              legend='Sold as'
              options={SOLD_AS}
              disabled={locked || !isNew}
              description={isNew ? undefined : "Can't be changed after the product was saved"}
              className='sm:grid-cols-2'
            />
          )}
        </form.AppField>
      )}
      <form.AppField name='packSizes'>
        {(field) => {
          const { errors } = field.state.meta;
          return (
            <div
              id='packSizes'
              tabIndex={-1}
              data-problem={errors.length > 0 || undefined}
              className='@container flex flex-col gap-3 outline-none'
            >
              <ol
                aria-label='Pack sizes'
                className='flex flex-col gap-3 @3xl:gap-2'
                style={{ '--pack-columns': columns } as CSSProperties}
              >
                {rows.map((row, index) => (
                  <PackSizeRow
                    key={row.key}
                    index={index}
                    order={order}
                    asked={asked}
                    loose={loose}
                    locked={locked}
                    canRemove={row.id === null && rows.length > 1}
                    onRemove={() => remove(index)}
                  />
                ))}
              </ol>
              {errors.length > 0 && (
                <FieldError errors={errors as ({ message?: string } | undefined)[]} />
              )}
              <div className='flex flex-wrap items-center gap-3'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={locked || rows.length >= MAX_PACK_SIZES}
                  onClick={add}
                >
                  Add pack size
                </Button>
                {rows.length >= MAX_PACK_SIZES && (
                  <span className='text-muted-foreground text-sm'>
                    A product has up to {MAX_PACK_SIZES} pack sizes.
                  </span>
                )}
              </div>
            </div>
          );
        }}
      </form.AppField>
    </FormSection>
  );
}
