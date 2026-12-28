'use client';

import type { ReactNode } from 'react';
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
import { Icons } from '@/components/icons';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { formatPaise } from '@/features/products/lib/money';
import { PackSizeCell } from '../../shared/components/pack-size-cell';
import { mrpWord, packSizeName } from '../../shared/lib/pack-size';
import type { PriceListItem, PricingAbilities } from '../../types';
import { setBy } from '../lib/price-text';
import type { PriceSort } from '../lib/url-state';
import { PriceButton } from './price-button';
import { PriceRowMenu, type PriceActions } from './price-row-menu';
import { SetByBadge } from './set-by-badge';

export interface PriceRowsProps {
  items: PriceListItem[];
  loading: boolean;
  abilities: PricingAbilities;
  picked: ReadonlySet<string>;
  onPick: (ids: string[], picked: boolean) => void;
  actions: PriceActions;
}

/** PRC-W1.1 one row per pack size, from 768 px up. */
export function PricesTable({
  items,
  loading,
  abilities,
  picked,
  onPick,
  actions,
  sort,
  onSort
}: PriceRowsProps & { sort: PriceSort; onSort: (sort: PriceSort) => void }) {
  const canSet = abilities.canSetPrices;
  const allPicked = items.length > 0 && items.every(({ pack_size: size }) => picked.has(size.id));
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Prices' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            {canSet && (
              <TableHead className='w-10'>
                <Checkbox
                  aria-label='Select all on this page'
                  checked={allPicked}
                  disabled={loading}
                  onCheckedChange={(checked) =>
                    onPick(
                      items.map(({ pack_size: size }) => size.id),
                      checked === true
                    )
                  }
                />
              </TableHead>
            )}
            <SortedHead by='name' label='Product' sort={sort} onSort={onSort} />
            <TableHead>MRP</TableHead>
            <TableHead>Selling price</TableHead>
            <TableHead>Set by</TableHead>
            <TableHead>Buying cost</TableHead>
            <SortedHead by='changed' label='Changed' sort={sort} onSort={onSort} />
            {canSet && (
              <TableHead>
                <span className='sr-only'>Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={canSet ? 8 : 6} rows={10} />
          ) : (
            items.map((item) => {
              const { pack_size: size } = item;
              return (
                <TableRow key={size.id} data-state={picked.has(size.id) ? 'selected' : undefined}>
                  {canSet && (
                    <TableCell>
                      <Checkbox
                        aria-label={`Select ${packSizeName(size)}`}
                        checked={picked.has(size.id)}
                        onCheckedChange={(checked) => onPick([size.id], checked === true)}
                      />
                    </TableCell>
                  )}
                  <TableCell className='min-w-52'>
                    <PackSizeCell packSize={size} />
                  </TableCell>
                  <TableCell>
                    <TwoLines second={mrpHint(item)}>
                      {size.mrp_paise === null ? 'None yet' : formatPaise(size.mrp_paise)}
                    </TwoLines>
                  </TableCell>
                  <TableCell>
                    <TwoLines second={offLine(item)}>
                      <PriceButton
                        item={item}
                        abilities={abilities}
                        onSet={() => actions.onSet(item)}
                      />
                    </TwoLines>
                  </TableCell>
                  <TableCell className='max-w-52 whitespace-normal'>
                    <TwoLines second={setBy(item).hint}>
                      <SetByBadge price={item} />
                    </TwoLines>
                  </TableCell>
                  <TableCell>
                    {item.cost_paise === null ? (
                      <span className='text-muted-foreground'>Not known</span>
                    ) : (
                      <TwoLines second={item.below_cost && <BelowCost />}>
                        {formatPaise(item.cost_paise)}
                      </TwoLines>
                    )}
                  </TableCell>
                  <TableCell
                    className='whitespace-nowrap'
                    title={item.changed_at ? formatWhenFull(item.changed_at) : undefined}
                  >
                    {item.changed_at ? formatWhen(item.changed_at) : '-'}
                  </TableCell>
                  {canSet && (
                    <TableCell className='text-right'>
                      <PriceRowMenu item={item} abilities={abilities} actions={actions} />
                    </TableCell>
                  )}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

/** The backend knows one direction for each: A to Z, or changed last first. */
function SortedHead({
  by,
  label,
  sort,
  onSort
}: {
  by: PriceSort;
  label: string;
  sort: PriceSort;
  onSort: (by: PriceSort) => void;
}) {
  const active = sort === by;
  const Icon = !active ? Icons.chevronsUpDown : by === 'name' ? Icons.chevronUp : Icons.chevronDown;
  return (
    <TableHead aria-sort={active ? (by === 'name' ? 'ascending' : 'descending') : undefined}>
      <Button variant='ghost' size='sm' className='-mx-2' onClick={() => onSort(by)}>
        {label}
        <Icon className='size-4' aria-hidden='true' />
      </Button>
    </TableHead>
  );
}

export const mrpHint = ({ pack_size: size, old_mrp_paise: old }: PriceListItem) =>
  old !== null
    ? `Old packs ${formatPaise(old)}`
    : size.loose && size.mrp_paise !== null
      ? mrpWord(size)
      : null;

export const offLine = ({
  percent_off: off,
  price_paise: price,
  pack_size: size
}: PriceListItem) =>
  price === null ? null : off ? `${off}% off` : price === size.mrp_paise ? 'At MRP' : null;

export const BelowCost = () => (
  <span className='text-destructive font-medium'>Sold below cost</span>
);

const TwoLines = ({ children, second }: { children: ReactNode; second: ReactNode }) => (
  <div className='flex flex-col items-start gap-0.5'>
    {children}
    {second && <span className='text-muted-foreground text-xs'>{second}</span>}
  </div>
);
