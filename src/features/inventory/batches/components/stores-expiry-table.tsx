import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { formatPaise } from '@/features/products/lib/money';
import { cn } from '@/lib/utils';
import type { StoreExpiry } from '../../types';

interface Props {
  stores: StoreExpiry[];
  loading: boolean;
  days: number;
  onOpen: (code: string) => void;
}

const Open = ({ store, onOpen }: { store: StoreExpiry['store']; onOpen: Props['onOpen'] }) => (
  <button
    type='button'
    className='text-left font-medium underline underline-offset-4'
    onClick={() => onOpen(store.code)}
  >
    {storeName(store)}
  </button>
);

const alarm = (pieces: number) => cn(pieces > 0 && 'text-destructive font-medium');

/** One line for each store, the one with the most to take off the shelf first. */
export function StoresExpiryTable({ stores, loading, days, onOpen }: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Expiry by store' aria-busy={loading || undefined}>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Store</TableHead>
              <TableHead className='text-right'>Batches that end soon</TableHead>
              <TableHead className='text-right'>Value at buying cost</TableHead>
              <TableHead className='text-right'>Pieces to take off</TableHead>
              <TableHead className='text-right'>Batches without a date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <SkeletonRows columns={5} rows={5} />
            ) : (
              stores.map(({ store, soon, take_off: over, no_date: none }) => (
                <TableRow key={store.id}>
                  <TableCell>
                    <Open store={store} onOpen={onOpen} />
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>{soon.batches}</TableCell>
                  <TableCell className='text-right tabular-nums'>
                    {formatPaise(soon.value_paise)}
                  </TableCell>
                  <TableCell className={cn('text-right tabular-nums', alarm(over.pieces))}>
                    {over.pieces}
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>{none.batches}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className='md:hidden'>
        {loading ? (
          <SkeletonCards label='Loading stores' />
        ) : (
          <ul aria-label='Expiry by store' className='flex flex-col gap-2'>
            {stores.map(({ store, soon, take_off: over }) => (
              <li key={store.id} className='flex flex-col gap-1 rounded-lg border p-3 text-sm'>
                <Open store={store} onOpen={onOpen} />
                <span>
                  {countOf(soon.batches, 'batch', 'batches')} within {days} days,{' '}
                  {formatPaise(soon.value_paise)}
                </span>
                <span className={cn('text-xs', alarm(over.pieces))}>
                  {countOf(over.pieces, 'piece')} to take off now
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
