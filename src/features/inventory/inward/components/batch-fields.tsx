'use client';

import { useSelector } from '@tanstack/react-form';
import { Button } from '@kiranamart/ui-web';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { formatPaise } from '@/features/products/lib/money';
import { dayAhead } from '../../purchase-orders/lib/dates';
import { useCountForm } from '../hooks/use-count-form';
import { BATCH_NUMBER_MAX, type CountedLine } from '../schemas/count-goods';
import { BatchNotes } from './batch-notes';

/** One batch: what is printed on the packs. With two or more also how many pieces it has. */
export function BatchFields({
  index,
  line,
  onRefuse,
  onRemove
}: {
  index: number;
  line: CountedLine;
  onRefuse: () => void;
  onRemove: () => void;
}) {
  const form = useCountForm();
  const batches = useSelector(form.store, ({ values }) => values.batches);
  const batch = batches[index];
  if (!batch) return null;
  const several = batches.length > 1;
  const { needs_batch_number, needs_date, mrp_paise: catalog, shelf_life_days: life } = line;
  const name = several ? `Batch ${index + 1}` : 'Batch';
  return (
    <fieldset aria-label={name} className='flex min-w-0 flex-col gap-4 rounded-lg border p-3'>
      {several && (
        <div className='flex items-center justify-between gap-3'>
          <strong className='text-sm'>{name}</strong>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            aria-label={`Remove batch ${index + 1}`}
            onClick={onRemove}
          >
            Remove
          </Button>
        </div>
      )}
      {several && (
        <form.AppField name={`batches[${index}].pieces`}>
          {(field) => (
            <field.TextField
              label='Pieces of this batch'
              required
              inputMode='numeric'
              autoComplete='off'
              maxLength={5}
            />
          )}
        </form.AppField>
      )}
      <div className='grid grid-cols-2 items-start gap-3'>
        <form.AppField name={`batches[${index}].batchNumber`}>
          {(field) => (
            <field.TextField
              label='Batch number'
              required={needs_batch_number}
              autoComplete='off'
              maxLength={BATCH_NUMBER_MAX}
              description={needs_batch_number ? 'On the pack' : 'Empty: number of this delivery'}
            />
          )}
        </form.AppField>
        <form.AppField name={`batches[${index}].expiresOn`}>
          {(field) => (
            <field.TextField
              label='Best before'
              required={needs_date}
              type='date'
              description={
                needs_date
                  ? 'Only month and year: its last day'
                  : life === null
                    ? 'If there is one on the pack'
                    : `Empty: ${formatDate(dayAhead(life))}, from the shelf life`
              }
            />
          )}
        </form.AppField>
      </div>
      <form.AppField name={`batches[${index}].mrp`}>
        {(field) => (
          <field.TextField
            label='MRP on the pack'
            inputMode='decimal'
            autoComplete='off'
            maxLength={12}
            description={
              catalog === null ? 'If there is one on the pack' : `Catalog: ${formatPaise(catalog)}`
            }
          />
        )}
      </form.AppField>
      <BatchNotes
        batch={batch}
        line={line}
        refuseLabel={several ? 'Refuse this batch' : 'Refuse them all'}
        onRefuse={onRefuse}
      />
    </fieldset>
  );
}
