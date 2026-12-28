import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { storeName } from '../../shared/lib/pack-size';
import type { PriceChange } from '../../types';
import { changedBy, SOURCE_LABELS } from '../lib/change-text';
import { PriceMove } from './price-move';

interface Props {
  changes: PriceChange[];
  loading: boolean;
  ofVendors: boolean;
  onOpen: (change: PriceChange) => void;
}

/** One line per change: when, what, where, old and new price, and why. Cards on a phone. */
export function ChangesTable(props: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Rows {...props} />
      </div>
      <div className='md:hidden'>
        <Cards {...props} />
      </div>
    </>
  );
}

const placeOf = ({ store, vendor }: PriceChange) =>
  store ? storeName(store) : vendor ? `${vendor.name}, ${vendor.number}` : 'Deleted';

function Rows({ changes, loading, ofVendors, onOpen }: Props) {
  return (
    <Table aria-label='Price changes' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>When</TableHead>
          <TableHead>Product</TableHead>
          <TableHead>{ofVendors ? 'Vendor' : 'Store'}</TableHead>
          <TableHead>Price</TableHead>
          <TableHead>Changed by</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={5} rows={8} />
        ) : (
          changes.map((change) => (
            <TableRow key={change.id}>
              <TableCell>{formatWhen(change.changed_at)}</TableCell>
              <TableCell className='whitespace-normal'>
                <ProductButton change={change} onOpen={onOpen} />
              </TableCell>
              <TableCell className='whitespace-normal'>{placeOf(change)}</TableCell>
              <TableCell>
                <PriceMove change={change} />
              </TableCell>
              <TableCell className='whitespace-normal'>
                <Reason change={change} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ changes, loading, onOpen }: Props) {
  if (loading) return <SkeletonCards label='Loading price changes' />;
  return (
    <ul aria-label='Price changes' className='flex flex-col gap-2'>
      {changes.map((change) => (
        <li key={change.id} className='flex flex-col gap-1.5 rounded-lg border p-3 text-sm'>
          <ProductButton change={change} onOpen={onOpen} />
          <PriceMove change={change} />
          <span className='text-muted-foreground text-xs'>
            {placeOf(change)}, {formatWhen(change.changed_at)}
          </span>
          <Reason change={change} />
        </li>
      ))}
    </ul>
  );
}

function ProductButton({
  change,
  onOpen
}: {
  change: PriceChange;
  onOpen: (change: PriceChange) => void;
}) {
  const { product, sku } = change;
  return (
    <span className='flex flex-col items-start'>
      <button
        type='button'
        className='text-left font-medium break-words hover:underline'
        onClick={() => onOpen(change)}
      >
        {product ?? 'Deleted product'}
      </button>
      {sku && <span className='text-muted-foreground text-xs'>{sku}</span>}
    </span>
  );
}

const Reason = ({ change }: { change: PriceChange }) => (
  <span className='flex flex-col items-start gap-1'>
    <Badge variant={change.source === 'hand' ? 'info' : 'outline'}>
      {SOURCE_LABELS[change.source]}
    </Badge>
    <span className='text-muted-foreground text-xs break-words'>{changedBy(change)}</span>
    {change.note && <span className='text-xs break-words'>“{change.note}”</span>}
  </span>
);
