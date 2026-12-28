'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import { StockHead } from '../../shared/components/stock-head';
import { StockNumbers } from '../../shared/components/stock-numbers';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import type { StockItem } from '../../types';

/** The one product whose movements are shown. */
export function ProductHeader({
  stock,
  onShowAll
}: {
  /** Undefined while it loads. */
  stock: StockItem | undefined;
  onShowAll: () => void;
}) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3'>
      {stock ? (
        <StockHead packSize={stock.pack_size} place={storeName(stock.store)}>
          <StockNumbers stock={stock} />
        </StockHead>
      ) : (
        <Skeleton className='h-14 w-64' />
      )}
      <Button type='button' variant='outline' onClick={onShowAll}>
        Show all products
      </Button>
    </div>
  );
}
