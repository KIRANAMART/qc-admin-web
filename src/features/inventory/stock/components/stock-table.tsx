'use client';

import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { SortHead, type SortState } from '@/components/sort-head';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { cn } from '@/lib/utils';
import { ProductCell } from '../../shared/components/product-cell';
import { ledgerHref } from '../../shared/lib/paths';
import { stockName } from '../../shared/lib/text';
import type { InventoryAbilities, StockItem } from '../../types';
import type { StockSort } from '../lib/url-state';
import { hasRowMenu, StockRowMenu, type StockActions } from './stock-row-menu';
import { StockStatusBadge } from './stock-status-badge';

export interface StockRowsProps {
  items: StockItem[];
  loading: boolean;
  abilities: InventoryAbilities;
  actions: StockActions;
}

const count = (n: number) => n.toLocaleString('en-IN');

/** INV-W1.1 one row per pack size, from 768 px up. */
export function StockTable({
  items,
  loading,
  abilities,
  actions,
  sort,
  onSort
}: StockRowsProps & { sort: StockSort; onSort: (sort: StockSort) => void }) {
  const menu = hasRowMenu(abilities);
  // The backend knows one direction for each: A to Z, least available first, changed last first.
  const state: SortState<StockSort> = { by: sort, direction: sort === 'changed' ? 'desc' : 'asc' };
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Stock' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='Product' sort={state} onSort={onSort} />
            <TableHead>On hand</TableHead>
            <TableHead>Reserved</TableHead>
            <SortHead by='available' label='Available' sort={state} onSort={onSort} />
            <TableHead>Reorder at</TableHead>
            <TableHead>Status</TableHead>
            <SortHead by='changed' label='Changed' sort={state} onSort={onSort} />
            {menu && (
              <TableHead>
                <span className='sr-only'>Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={menu ? 8 : 7} rows={10} />
          ) : (
            items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className='min-w-52'>
                  <ProductCell
                    packSize={item.pack_size}
                    href={
                      abilities.canViewMovements
                        ? ledgerHref({ store: item.store.code, product: item.id })
                        : null
                    }
                  />
                </TableCell>
                <TableCell className='font-medium tabular-nums'>{count(item.on_hand)}</TableCell>
                <TableCell className='tabular-nums'>
                  <ReservedButton item={item} onShow={actions.onShowReserved} />
                </TableCell>
                <TableCell
                  className={cn(
                    'font-medium tabular-nums',
                    item.available === 0 && 'text-destructive'
                  )}
                >
                  {count(item.available)}
                </TableCell>
                <TableCell className='tabular-nums'>
                  {item.reorder_level !== null ? (
                    count(item.reorder_level)
                  ) : abilities.canEditStock ? (
                    <Button
                      variant='link'
                      className='h-auto p-0'
                      aria-label={`Set reorder level of ${stockName(item.pack_size)}`}
                      onClick={() => actions.onSetLevel(item)}
                    >
                      Set
                    </Button>
                  ) : (
                    <span className='text-muted-foreground'>Not set</span>
                  )}
                </TableCell>
                <TableCell>
                  <StockStatusBadge status={item.status} />
                </TableCell>
                <TableCell
                  className='whitespace-nowrap'
                  title={item.stock_changed_at ? formatWhenFull(item.stock_changed_at) : undefined}
                >
                  {item.stock_changed_at ? formatWhen(item.stock_changed_at) : '-'}
                </TableCell>
                {menu && (
                  <TableCell className='text-right'>
                    <StockRowMenu item={item} abilities={abilities} actions={actions} />
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

/** Opens who holds the pieces; 0 has nothing to open. */
export function ReservedButton({
  item,
  suffix = '',
  onShow
}: {
  item: StockItem;
  suffix?: string;
  onShow: (item: StockItem) => void;
}) {
  if (item.reserved === 0) return <>0{suffix}</>;
  return (
    <button
      type='button'
      className='underline underline-offset-4'
      aria-label={`${item.reserved} reserved of ${stockName(item.pack_size)}, show the orders`}
      onClick={() => onShow(item)}
    >
      {count(item.reserved)}
      {suffix}
    </button>
  );
}
