'use client';

import { useSelector } from '@tanstack/react-form';
import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import { readRupees } from '@/features/pricing/shared/schemas/rupees';
import { formatPaise } from '@/features/products/lib/money';
import { CellInput } from '../../shared/components/cell-input';
import { useOrderForm } from '../hooks/use-order-form';
import { priceChange, type LineFacts } from '../lib/line-facts';
import { lineSum } from '../lib/order-money';

/** Columns of a line on a wide screen; the head of the list has the same. */
export const LINE_GRID =
  'md:grid md:grid-cols-[minmax(0,1fr)_6rem_7.5rem_3.5rem_7rem_5.5rem_2.5rem] md:gap-3';

/** One product of the order. A card on a phone. */
export function OrderLineRow({
  index,
  facts,
  disabled,
  onRemove
}: {
  index: number;
  facts: LineFacts;
  disabled: boolean;
  onRemove: () => void;
}) {
  const form = useOrderForm();
  const line = useSelector(form.store, ({ values }) => values.lines[index]);
  if (!line) return null;
  const { name, packSize, gstRate, available, suggested, lastPaise, elsewhere, sellsIt } = facts;
  const sum = lineSum(line, gstRate);
  const hint = !sellsIt
    ? 'A medicine. This supplier has no licence for it'
    : (priceChange(readRupees(line.price), lastPaise) ??
      (elsewhere && `Last bought from ${elsewhere}`));
  const last = lastPaise === null ? 'New here' : formatPaise(lastPaise);
  return (
    <li className={`flex flex-col gap-3 p-3 text-sm md:items-start ${LINE_GRID}`}>
      <div className='flex min-w-0 items-start gap-2.5'>
        {packSize && <PackSizePicture packSize={packSize} className='size-10 shrink-0' />}
        <div className='flex min-w-0 flex-1 flex-col'>
          <span className='font-medium break-words'>{name}</span>
          {available !== null && (
            <span className='text-muted-foreground text-xs'>
              {available.toLocaleString('en-IN')} available
              {!!suggested && `, suggested ${suggested.toLocaleString('en-IN')}`}
            </span>
          )}
          {hint && <span className='text-xs font-medium'>{hint}</span>}
        </div>
        <Remove name={name} disabled={disabled} onRemove={onRemove} className='md:hidden' />
      </div>
      <div className='grid grid-cols-2 gap-3 md:contents'>
        <form.AppField name={`lines[${index}].pieces`}>
          {() => (
            <CellInput
              label='Pieces'
              name={`Pieces, ${name}`}
              inputMode='numeric'
              maxLength={5}
              disabled={disabled}
            />
          )}
        </form.AppField>
        <form.AppField name={`lines[${index}].price`}>
          {() => (
            <CellInput
              label='Price, no GST'
              name={`Price without GST, ${name}`}
              inputMode='decimal'
              maxLength={12}
              placeholder='0.00'
              disabled={disabled}
            />
          )}
        </form.AppField>
      </div>
      <span className='tabular-nums max-md:hidden md:pt-2'>{gstRate}%</span>
      <span className='tabular-nums md:pt-2 md:text-right'>
        <span className='md:hidden'>
          {sum ? <strong>{formatPaise(sum.goods)}</strong> : 'No amount yet'}
          {gstRate > 0 && ` + ${gstRate}% GST`}
          {`, last price ${last === 'New here' ? 'none' : last}`}
        </span>
        <span className='max-md:hidden'>{sum && formatPaise(sum.goods)}</span>
      </span>
      <span className='text-muted-foreground text-xs tabular-nums max-md:hidden md:pt-2.5'>
        {last}
      </span>
      <Remove name={name} disabled={disabled} onRemove={onRemove} className='max-md:hidden' />
    </li>
  );
}

const Remove = ({
  name,
  disabled,
  onRemove,
  className
}: {
  name: string;
  disabled: boolean;
  onRemove: () => void;
  className: string;
}) => (
  <Button
    type='button'
    variant='ghost'
    size='icon'
    aria-label={`Remove ${name}`}
    disabled={disabled}
    className={className}
    onClick={onRemove}
  >
    <Icons.close className='size-4' aria-hidden='true' />
  </Button>
);
