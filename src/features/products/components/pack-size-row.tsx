'use client';

import { useSelector } from '@tanstack/react-form';
import { useState } from 'react';
import { Button, Input } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import { DragHandle, DropLine } from '@/features/catalog-masters/shared/components/drag-handle';
import type { DragOrder } from '@/features/catalog-masters/shared/hooks/use-drag-order';
import type { CatalogStatus } from '@/features/catalog-masters/shared/types';
import { cn } from '@/lib/utils';
import { useProductForm } from '../hooks/use-product-form';
import { isAnswered } from '../lib/answers';
import { PACK_UNITS, toSize } from '../lib/pack-size';
import { packSizeName, type PackSizeInput } from '../schemas/product';
import type { PackUnit } from '../types';
import { AnswerField } from './answer-field';
import { FieldShell } from './field-shell';

/**
 * One pack size: a line of a table on a wide screen, where only the first line shows the labels,
 * and a card on a phone. A finished card folds up there, so a long list stays readable.
 */
export function PackSizeRow({
  index,
  order,
  asked,
  loose,
  locked,
  canRemove,
  onRemove
}: {
  index: number;
  order: DragOrder;
  asked: Attribute[];
  loose: boolean;
  locked: boolean;
  canRemove: boolean;
  onRemove: () => void;
}) {
  const form = useProductForm();
  const row = useSelector(form.store, ({ values }) => values.packSizes[index]);
  const hasProblem = useSelector(form.store, ({ fieldMeta }) =>
    Object.entries(fieldMeta).some(
      ([name, meta]) => name.startsWith(`packSizes[${index}].`) && meta && meta.errors.length > 0
    )
  );
  const [open, setOpen] = useState(() => index === 0 || !row || !isFinished(row, asked));
  if (!row) return null;

  const name = `pack size ${index + 1}`;
  const label = index === 0 ? 'text-xs' : 'text-xs @3xl:sr-only';
  const folded = !open && !hasProblem && isFinished(row, asked);
  const text = packSizeName(row, asked);
  return (
    <li
      ref={order.itemRef(row.key)}
      aria-label={`Pack size ${index + 1}`}
      className={cn(
        'relative rounded-lg border p-3 @3xl:rounded-none @3xl:border-0 @3xl:p-0',
        order.dragging === index && 'opacity-50'
      )}
    >
      <DropLine at={order.lineAt(index)} />
      <div className={cn('flex items-center justify-between gap-2 @3xl:hidden', !folded && 'mb-3')}>
        <span className='flex min-w-0 flex-col text-sm'>
          <strong className='truncate'>{text || `Pack size ${index + 1}`}</strong>
          {folded && (
            <span className='text-muted-foreground truncate text-xs'>
              {[
                row.mrp ? `₹${row.mrp}` : 'No MRP',
                row.sku || 'SKU made for you',
                ...(row.status === 'hidden' ? ['Hidden'] : [])
              ].join(' · ')}
            </span>
          )}
        </span>
        <span className='flex shrink-0 items-center gap-1'>
          {folded ? (
            <Button
              type='button'
              variant='outline'
              size='sm'
              aria-label={`Edit ${name}`}
              onClick={() => setOpen(true)}
            >
              Edit
            </Button>
          ) : (
            canRemove && <RemoveButton name={name} disabled={locked} onClick={onRemove} />
          )}
          <DragHandle name={name} order={order} index={index} className='size-9' />
        </span>
      </div>

      <div
        className={cn(
          'grid grid-cols-2 items-start gap-3 @3xl:grid @3xl:grid-cols-(--pack-columns) @3xl:gap-2',
          folded && 'hidden'
        )}
      >
        <DragHandle
          name={name}
          order={order}
          index={index}
          className={cn('hidden h-9 @3xl:flex', index === 0 && '@3xl:mt-6')}
        />
        <TextCell
          index={index}
          name='size'
          label='Size'
          required
          placeholder='500'
          decimal
          labelClassName={label}
          disabled={locked}
        />
        <form.AppField name={`packSizes[${index}].unit`}>
          {(field) => (
            <FieldShell label='Unit' labelClassName={label}>
              {(control) => (
                <NativeSelect
                  {...control}
                  className='w-full'
                  value={field.state.value}
                  disabled={locked}
                  onChange={(e) => field.handleChange(e.target.value as PackUnit)}
                >
                  {PACK_UNITS.map((unit) => (
                    <NativeSelectOption key={unit} value={unit}>
                      {unit}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </FieldShell>
          )}
        </form.AppField>
        {asked.map((attribute) => (
          <form.AppField key={attribute.id} name={`packSizes[${index}].answers.${attribute.id}`}>
            {() => (
              <AnswerField
                attribute={attribute}
                disabled={locked}
                labelClassName={label}
                className='col-span-2 @3xl:col-span-1'
              />
            )}
          </form.AppField>
        ))}
        <TextCell
          index={index}
          name='mrp'
          label={loose ? 'Highest price, ₹' : 'MRP, ₹'}
          required
          placeholder='0.00'
          decimal
          labelClassName={label}
          disabled={locked}
        />
        <TextCell
          index={index}
          name='sku'
          label='SKU'
          placeholder='Made for you'
          labelClassName={label}
          className='col-span-2 @3xl:col-span-1'
          // Shelf labels use it.
          disabled={locked || row.id !== null}
        />
        {!loose && (
          <TextCell
            index={index}
            name='barcode'
            label='Barcode'
            placeholder='Scan or type'
            labelClassName={label}
            className='col-span-2 @3xl:col-span-1'
            disabled={locked}
          />
        )}
        <form.AppField name={`packSizes[${index}].status`}>
          {(field) => (
            <FieldShell label='Status' labelClassName={label}>
              {(control) => (
                <NativeSelect
                  {...control}
                  className='w-full'
                  value={field.state.value}
                  disabled={locked}
                  onChange={(e) => field.handleChange(e.target.value as CatalogStatus)}
                >
                  <NativeSelectOption value='active'>Active</NativeSelectOption>
                  <NativeSelectOption value='hidden'>Hidden</NativeSelectOption>
                </NativeSelect>
              )}
            </FieldShell>
          )}
        </form.AppField>
        <span className={cn('hidden @3xl:block', index === 0 && 'pt-6')}>
          <RemoveButton
            name={name}
            disabled={locked || !canRemove}
            title={row.id ? 'A saved pack size can be hidden, not removed' : undefined}
            onClick={onRemove}
          />
        </span>
      </div>
    </li>
  );
}

const isFinished = (row: PackSizeInput, asked: Attribute[]) =>
  toSize(row.size) !== null &&
  row.mrp.trim() !== '' &&
  asked.every((attribute) => !attribute.required || isAnswered(row.answers, attribute));

function RemoveButton({
  name,
  ...props
}: {
  name: string;
  disabled: boolean;
  title?: string;
  onClick: () => void;
}) {
  return (
    <Button type='button' variant='ghost' size='icon' aria-label={`Remove ${name}`} {...props}>
      <Icons.close className='size-4' aria-hidden='true' />
    </Button>
  );
}

function TextCell({
  index,
  name,
  label,
  required,
  placeholder,
  decimal = false,
  disabled,
  labelClassName,
  className
}: {
  index: number;
  name: 'size' | 'mrp' | 'sku' | 'barcode';
  label: string;
  required?: boolean;
  placeholder: string;
  decimal?: boolean;
  disabled: boolean;
  labelClassName: string;
  className?: string;
}) {
  const form = useProductForm();
  return (
    <form.AppField name={`packSizes[${index}].${name}`}>
      {(field) => (
        <FieldShell
          label={label}
          required={required}
          labelClassName={labelClassName}
          className={className}
        >
          {(control) => (
            <Input
              {...control}
              autoComplete='off'
              inputMode={decimal ? 'decimal' : name === 'barcode' ? 'numeric' : undefined}
              placeholder={placeholder}
              value={field.state.value}
              disabled={disabled}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              // A barcode scanner ends with Enter; that must not save the form.
              onKeyDown={(e) => name === 'barcode' && e.key === 'Enter' && e.preventDefault()}
            />
          )}
        </FieldShell>
      )}
    </form.AppField>
  );
}
