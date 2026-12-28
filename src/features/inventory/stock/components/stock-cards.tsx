'use client';

import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { ProductCell } from '../../shared/components/product-cell';
import { ledgerHref } from '../../shared/lib/paths';
import { hasRowMenu, StockRowMenu } from './stock-row-menu';
import { StockStatusBadge } from './stock-status-badge';
import { ReservedButton, type StockRowsProps } from './stock-table';

/** The same rows on a phone. */
export function StockCards({ items, loading, abilities, actions }: StockRowsProps) {
  if (loading) return <SkeletonCards label='Loading stock' />;
  return (
    <ul aria-label='Stock' className='flex flex-col gap-2'>
      {items.map((item) => (
        <li key={item.id} className='flex items-start gap-3 rounded-lg border p-3 text-sm'>
          <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
            <ProductCell
              packSize={item.pack_size}
              href={
                abilities.canViewMovements
                  ? ledgerHref({ store: item.store.code, product: item.id })
                  : null
              }
            />
            <span className='flex flex-wrap items-center gap-2'>
              <strong className='tabular-nums'>
                {item.available.toLocaleString('en-IN')} available
              </strong>
              <StockStatusBadge status={item.status} />
            </span>
            <span className='text-muted-foreground text-xs tabular-nums'>
              {item.on_hand.toLocaleString('en-IN')} on hand ·{' '}
              <ReservedButton item={item} suffix=' reserved' onShow={actions.onShowReserved} />
            </span>
            <span className='text-muted-foreground text-xs'>
              {item.reorder_level === null
                ? 'No reorder level'
                : `Reorder at ${item.reorder_level.toLocaleString('en-IN')}`}
            </span>
          </div>
          {hasRowMenu(abilities) && (
            <StockRowMenu item={item} abilities={abilities} actions={actions} />
          )}
        </li>
      ))}
    </ul>
  );
}
