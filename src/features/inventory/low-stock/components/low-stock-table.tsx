import {
  Button,
  Checkbox,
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
import { cn } from '@/lib/utils';
import { ProductCell } from '../../shared/components/product-cell';
import { ledgerHref } from '../../shared/lib/paths';
import { stockName } from '../../shared/lib/text';
import type { InventoryAbilities, LowStockLine } from '../../types';
import type { Selection } from '../lib/selection';
import { LowStockBadge } from './low-stock-badge';

interface Props {
  lines: LowStockLine[];
  loading: boolean;
  /** All stores together: say which one. */
  withStore: boolean;
  abilities: InventoryAbilities;
  selected: Selection;
  onSelect: (line: LowStockLine, selected: boolean) => void;
  onEditLevel: (line: LowStockLine) => void;
}

/** What runs out, sold out first. Cards on a phone. */
export function LowStockTable(props: Props) {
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

const n = (value: number) => value.toLocaleString('en-IN');

const productHref = ({ stock_item: item }: LowStockLine, abilities: InventoryAbilities) =>
  abilities.canViewMovements ? ledgerHref({ store: item.store.code, product: item.id }) : null;

function Rows({ lines, loading, withStore, abilities, selected, onSelect, onEditLevel }: Props) {
  const { canOrder } = abilities;
  return (
    <Table aria-label='Low stock' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          {canOrder && (
            <TableHead className='w-10'>
              <span className='sr-only'>Select</span>
            </TableHead>
          )}
          <TableHead>Product</TableHead>
          {withStore && <TableHead>Store</TableHead>}
          <TableHead>Available</TableHead>
          <TableHead>Reorder at</TableHead>
          <TableHead>On order</TableHead>
          {canOrder && <TableHead>Suggested</TableHead>}
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={5 + (withStore ? 1 : 0) + (canOrder ? 2 : 0)} rows={8} />
        ) : (
          lines.map((line) => (
            <TableRow key={line.stock_item.id}>
              {canOrder && (
                <TableCell>
                  <Tick line={line} selected={selected} onSelect={onSelect} />
                </TableCell>
              )}
              <TableCell className='min-w-52'>
                <ProductCell
                  packSize={line.stock_item.pack_size}
                  href={productHref(line, abilities)}
                />
              </TableCell>
              {withStore && (
                <TableCell className='whitespace-normal'>{line.stock_item.store.name}</TableCell>
              )}
              <TableCell>
                <Available line={line} />
              </TableCell>
              <TableCell>
                <Level line={line} abilities={abilities} onEditLevel={onEditLevel} />
              </TableCell>
              <TableCell className='tabular-nums'>
                {line.on_order > 0 ? (
                  n(line.on_order)
                ) : (
                  <span className='text-muted-foreground'>Nothing</span>
                )}
              </TableCell>
              {canOrder && (
                <TableCell className='font-medium tabular-nums'>
                  {line.suggested_order ? n(line.suggested_order) : ''}
                </TableCell>
              )}
              <TableCell>
                <LowStockBadge status={line.status} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ lines, loading, withStore, abilities, selected, onSelect, onEditLevel }: Props) {
  if (loading) return <SkeletonCards label='Loading low stock' />;
  return (
    <ul aria-label='Low stock' className='flex flex-col gap-2'>
      {lines.map((line) => (
        <li key={line.stock_item.id} className='flex gap-3 rounded-lg border p-3 text-sm'>
          {abilities.canOrder && <Tick line={line} selected={selected} onSelect={onSelect} />}
          <div className='flex min-w-0 flex-1 flex-col items-start gap-1.5'>
            <ProductCell packSize={line.stock_item.pack_size} href={productHref(line, abilities)} />
            {withStore && (
              <span className='text-muted-foreground text-xs'>{line.stock_item.store.name}</span>
            )}
            <span className='flex flex-wrap items-center gap-x-1'>
              <span>
                <Available line={line} /> available, reorder at
              </span>
              <Level line={line} abilities={abilities} onEditLevel={onEditLevel} />
            </span>
            <LowStockBadge status={line.status} />
            {line.on_order > 0 && (
              <span className='text-muted-foreground text-xs'>{n(line.on_order)} on order</span>
            )}
            {abilities.canOrder && !!line.suggested_order && (
              <span className='text-muted-foreground text-xs'>
                Suggested order: {n(line.suggested_order)}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

const Available = ({ line: { stock_item: item } }: { line: LowStockLine }) => (
  <strong className={cn('font-medium tabular-nums', item.available <= 0 && 'text-destructive')}>
    {n(item.available)}
  </strong>
);

function Level({
  line,
  abilities,
  onEditLevel
}: Pick<Props, 'abilities' | 'onEditLevel'> & { line: LowStockLine }) {
  const { reorder_level: level, pack_size: size } = line.stock_item;
  return (
    <span className='inline-flex items-center gap-2 tabular-nums'>
      {level === null ? 'Not set' : n(level)}
      {abilities.canEditStock && (
        <Button
          type='button'
          variant='link'
          size='sm'
          className='h-auto min-h-9 px-0'
          aria-label={`Set the reorder level of ${stockName(size)}`}
          onClick={() => onEditLevel(line)}
        >
          {level === null ? 'Set' : 'Edit'}
        </Button>
      )}
    </span>
  );
}

const Tick = ({
  line,
  selected,
  onSelect
}: Pick<Props, 'selected' | 'onSelect'> & { line: LowStockLine }) => (
  <Checkbox
    aria-label={`Select ${stockName(line.stock_item.pack_size)}, ${line.stock_item.store.name}`}
    checked={selected.has(line.stock_item.id)}
    onCheckedChange={(checked) => onSelect(line, checked)}
  />
);
