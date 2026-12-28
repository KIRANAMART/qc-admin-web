'use client';

import { Badge, Button } from '@kiranamart/ui-web';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { StockHead } from '../../shared/components/stock-head';
import { useStockBatches } from '../../stock/api/use-stock-batches';
import type { StockBatch } from '../../types';
import { batchName, cameText, isOver } from '../lib/batch-text';

/** First expiry, first out: the store puts the batch that ends first in front. */
export function PickingPanel({ id, onClose }: { id: string | null; onClose: () => void }) {
  return (
    <MasterPanel
      open={id !== null}
      title='Which batch first?'
      description='The one that ends first goes out first.'
      onClose={onClose}
    >
      {id && <Loaded key={id} id={id} onClose={onClose} />}
    </MasterPanel>
  );
}

function Loaded({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isError, error, refetch } = useStockBatches(id, true);
  if (isError && !data) {
    return (
      <PanelProblem what='product' error={error} onRetry={() => void refetch()} onClose={onClose} />
    );
  }
  if (!data) return <FormSkeleton label='Loading batches' fields={3} />;
  const [first] = data;
  // Pieces past their last day are off sale, so nobody packs them.
  const sellable = data.filter((batch) => !isOver(batch));
  return (
    <div className='flex flex-1 flex-col gap-4 text-sm'>
      {first && (
        <StockHead packSize={first.stock_item.pack_size} place={storeName(first.stock_item.store)}>
          <span>
            {countOf(first.stock_item.on_hand, 'piece')} on hand, in{' '}
            {countOf(data.length, 'batch', 'batches')}
          </span>
        </StockHead>
      )}
      {data.length === 0 ? (
        <p>No batch of this product has pieces left.</p>
      ) : (
        <p>Packers take the batch on top first. It is the one that ends first.</p>
      )}
      <ol className='flex flex-col gap-2'>
        {data.map((batch) => (
          <BatchItem key={batch.id} batch={batch} place={sellable.indexOf(batch) + 1} />
        ))}
      </ol>
      <div className='mt-auto border-t py-4'>
        <Button type='button' variant='outline' onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

/** `place` 0 = not sold any more. */
function BatchItem({ batch, place }: { batch: StockBatch; place: number }) {
  return (
    <li className='flex items-start gap-3 rounded-lg border p-3'>
      <span className='w-5 text-xl font-semibold tabular-nums'>{place || '-'}</span>
      <div className='flex min-w-0 flex-1 flex-col items-start gap-0.5'>
        <span className='flex flex-wrap items-center gap-2'>
          <strong>{batchName(batch)}</strong>
          {place === 1 && <Badge variant='success'>Pick first</Badge>}
          {place === 0 && <Badge variant='destructive'>Take off</Badge>}
        </span>
        <span>
          {batch.expires_on ? `Best before ${formatDate(batch.expires_on)}` : 'No date, goes last'}
        </span>
        <span className='text-muted-foreground text-xs'>
          {batch.sell_until && `Sell until ${formatDate(batch.sell_until)}. `}
          {cameText(batch)}
        </span>
      </div>
      <span className='whitespace-nowrap'>
        <strong>{batch.pieces.toLocaleString('en-IN')}</strong> left
      </span>
    </li>
  );
}
