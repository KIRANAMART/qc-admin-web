import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { cn } from '@/lib/utils';
import { TwoLines } from '../../shared/components/two-lines';
import { stockName } from '../../shared/lib/text';
import type { BuyingAbilities, StockBatch } from '../../types';
import { batchName, cameText, isOver, timeLeft } from '../lib/batch-text';
import { BatchBadge } from './batch-badge';
import { BatchRowMenu, type BatchActions } from './batch-row-menu';

interface Props {
  batches: StockBatch[];
  loading: boolean;
  /** Up to so many days left count as "ends soon". */
  soonDays: number;
  abilities: BuyingAbilities;
  actions: BatchActions;
}

/** One line per batch, the last day to sell first. Cards on a phone, always a table on paper. */
export function BatchesTable(props: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block print:block'>
        <Rows {...props} />
      </div>
      <div className='md:hidden print:hidden'>
        <Cards {...props} />
      </div>
    </>
  );
}

const day = (date: string | null) => (date ? formatDate(date) : '-');

const Left = ({ batch }: { batch: StockBatch }) => (
  <span className={cn('font-medium', isOver(batch) && 'text-destructive')}>{timeLeft(batch)}</span>
);

/** Opens which batch goes first. */
const Name = ({ batch, onPicking }: { batch: StockBatch } & Pick<BatchActions, 'onPicking'>) => (
  <button
    type='button'
    className='text-left font-medium break-words underline-offset-4 hover:underline'
    onClick={() => onPicking(batch)}
  >
    {stockName(batch.stock_item.pack_size)}
  </button>
);

function Rows({ batches, loading, abilities, actions }: Props) {
  return (
    <Table aria-label='Batches' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Batch</TableHead>
          <TableHead>Best before</TableHead>
          <TableHead>Sell until</TableHead>
          <TableHead>Time left</TableHead>
          <TableHead className='text-right'>Left</TableHead>
          <TableHead className='print:hidden'>
            <span className='sr-only'>Actions</span>
          </TableHead>
          <TableHead className='hidden print:table-cell'>Done</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={7} rows={8} />
        ) : (
          batches.map((batch) => (
            <TableRow key={batch.id}>
              <TableCell className='min-w-52 whitespace-normal print:min-w-0'>
                <div className='flex items-center gap-3'>
                  {batch.stock_item.pack_size && (
                    <PackSizePicture packSize={batch.stock_item.pack_size} />
                  )}
                  <Name batch={batch} onPicking={actions.onPicking} />
                </div>
              </TableCell>
              <TableCell>
                <TwoLines second={cameText(batch)}>{batchName(batch)}</TwoLines>
              </TableCell>
              <TableCell>{day(batch.expires_on)}</TableCell>
              <TableCell>{day(batch.sell_until)}</TableCell>
              <TableCell>
                <Left batch={batch} />
              </TableCell>
              <TableCell className='text-right font-medium tabular-nums'>
                {batch.pieces.toLocaleString('en-IN')}
              </TableCell>
              <TableCell className='print:hidden'>
                <div className='flex justify-end gap-2'>
                  {isOver(batch) && abilities.canTakeOff && (
                    <Button variant='outline' onClick={() => actions.onTakeOff(batch)}>
                      Take off
                    </Button>
                  )}
                  <BatchRowMenu batch={batch} abilities={abilities} actions={actions} />
                </div>
              </TableCell>
              <TableCell className='hidden print:table-cell'>
                <span aria-hidden='true' className='block size-5 border' />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ batches, loading, soonDays, abilities, actions }: Props) {
  if (loading) return <SkeletonCards label='Loading batches' />;
  return (
    <ul aria-label='Batches' className='flex flex-col gap-2'>
      {batches.map((batch) => (
        <li key={batch.id} className='flex items-start gap-3 rounded-lg border p-3 text-sm'>
          {batch.stock_item.pack_size && (
            <PackSizePicture packSize={batch.stock_item.pack_size} className='size-11' />
          )}
          <div className='flex min-w-0 flex-1 flex-col items-start gap-1'>
            <Name batch={batch} onPicking={actions.onPicking} />
            <span>
              <strong>{batch.pieces.toLocaleString('en-IN')} left</strong>
              {batch.sell_until && `, sell until ${day(batch.sell_until)}`}
            </span>
            <span className='flex flex-wrap items-center gap-2'>
              <BatchBadge batch={batch} soonDays={soonDays} />
              {batch.days_left !== null && <Left batch={batch} />}
            </span>
            <span className='text-muted-foreground text-xs'>
              {batchName(batch)}
              {batch.expires_on && `, best before ${day(batch.expires_on)}`}
            </span>
            {isOver(batch) && abilities.canTakeOff && (
              <Button
                variant='outline'
                className='mt-1 h-11'
                onClick={() => actions.onTakeOff(batch)}
              >
                Take off the shelf
              </Button>
            )}
          </div>
          <BatchRowMenu batch={batch} abilities={abilities} actions={actions} />
        </li>
      ))}
    </ul>
  );
}
