'use client';

import { Button, Input } from '@kiranamart/ui-web';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { stockName } from '../../shared/lib/text';
import type { StockBatch } from '../../types';
import { useDateEdits } from '../hooks/use-date-edits';
import { cameText } from '../lib/batch-text';

/** Pieces without a date are sold last and nobody gets a warning, so the dates are typed here. */
export function NoDateList({
  batches,
  loading,
  canEdit
}: {
  batches: StockBatch[];
  loading: boolean;
  canEdit: boolean;
}) {
  const { dates, problems, saving, typed, type, save } = useDateEdits();
  return (
    <form
      noValidate
      aria-label='Dates of batches'
      className='flex flex-col gap-3'
      onSubmit={(e) => {
        e.preventDefault();
        void save(batches);
      }}
    >
      <p className='text-sm'>
        These pieces came in without a date, for example with a first stock count. They are sold
        last and nobody gets a warning.
        {canEdit && ' Read the date on the pack and type it.'}
      </p>
      {loading ? (
        <SkeletonCards label='Loading batches' />
      ) : (
        <ul aria-label='Batches without a date' className='divide-y rounded-lg border'>
          {batches.map((batch) => {
            const { pack_size: size } = batch.stock_item;
            const id = `date-${batch.id}`;
            const problem = problems[batch.id];
            return (
              <li
                key={batch.id}
                className='flex flex-col gap-3 p-3 text-sm md:flex-row md:items-center'
              >
                <div className='flex min-w-0 flex-1 items-center gap-3'>
                  {size && <PackSizePicture packSize={size} />}
                  <span className='flex min-w-0 flex-col'>
                    <span className='font-medium break-words'>{stockName(size)}</span>
                    <span className='text-muted-foreground text-xs'>
                      {batch.pieces.toLocaleString('en-IN')} left · {cameText(batch)}
                    </span>
                  </span>
                </div>
                {canEdit && (
                  <div className='flex flex-col gap-1 md:w-56'>
                    <Input
                      id={id}
                      type='date'
                      aria-label={`Best before, ${stockName(size)}`}
                      aria-invalid={problem ? true : undefined}
                      aria-describedby={problem ? `${id}-error` : undefined}
                      className='max-md:h-11'
                      min={batch.received_on}
                      disabled={saving}
                      value={dates[batch.id] ?? ''}
                      onChange={(e) => type(batch.id, e.target.value)}
                    />
                    {problem && (
                      <span id={`${id}-error`} role='alert' className='text-destructive text-xs'>
                        {problem}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {typed > 0 && (
        <div className='bg-background sticky bottom-0 flex flex-col gap-3 border-t py-3 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-sm'>
            <strong>{countOf(typed, 'date')} typed.</strong> The oldest date on the shelf is enough.
          </p>
          <Button type='submit' className='max-md:h-11' loading={saving}>
            Save {countOf(typed, 'date')}
          </Button>
        </div>
      )}
    </form>
  );
}
