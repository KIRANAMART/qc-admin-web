'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { BrandFilter } from '@/features/products/components/brand-filter';
import { CategoryFilter } from '@/features/products/components/category-filter';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { StoreBar } from '../../shared/components/store-bar';
import { LevelPanel } from '../../stock/components/level-panel';
import type { InventoryAbilities, LowStockLine, LowStockStatus, Store } from '../../types';
import { useLowStock } from '../api/use-low-stock';
import type { Selection } from '../lib/selection';
import { lowStockUrlState } from '../lib/url-state';
import { LevelsPanel } from './levels-panel';
import { LowStockTable } from './low-stock-table';
import { OrderBar } from './order-bar';

const EMPTY: Record<LowStockStatus, { title: string; text: string }> = {
  out: { title: 'Nothing is out of stock', text: 'Every product has pieces left to sell.' },
  low: { title: 'Nothing is running low', text: 'No other product is at its reorder level.' },
  enough_ordered: {
    title: 'Nothing is on its way',
    text: 'Products that run low, but are ordered already, show here.'
  }
};

export function LowStockView({
  store,
  stores,
  abilities,
  onStore
}: {
  /** Null = all stores of the person. */
  store: Store | null;
  stores: Store[];
  abilities: InventoryAbilities;
  onStore: (code: string) => void;
}) {
  const [url, setUrl] = useQueryStates(lowStockUrlState, { history: 'replace' });
  const [selected, setSelected] = useState<Selection>(new Map());
  const list = useLowStock({
    storeId: store?.id ?? null,
    status: url.status,
    search: url.q,
    categoryId: url.category,
    brandId: url.brand,
    page: url.page,
    perPage: url.size
  });
  const lines = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const counts = list.data?.meta.status_counts;
  const withoutLevel = list.data?.meta.without_level ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const active = [url.category, url.brand].filter((value) => value !== null).length;
  const filtered = url.q.trim() !== '' || active > 0;
  // Levels are set for one store at a time.
  const canSetLevels = store !== null && abilities.canEditStock && withoutLevel > 0;

  const pastTheEnd = loaded && lines.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, category: null, brand: null, page: null });

  function select(line: LowStockLine, on: boolean) {
    setSelected((old) => {
      const next = new Map(old);
      if (on) next.set(line.stock_item.id, line);
      else next.delete(line.stock_item.id);
      return next;
    });
  }

  return (
    <div className='flex flex-col gap-4'>
      <StoreBar
        stores={stores}
        store={store}
        all='All my stores'
        onPick={(code) => {
          void setUrl({ page: null, level: null, levels: null });
          onStore(code);
        }}
      />
      <LineTabs
        label='Low stock'
        tabs={[
          { value: 'all', label: 'All', count: counts?.all },
          { value: 'out', label: 'Out of stock', count: counts?.out },
          { value: 'low', label: 'Low', count: counts?.low },
          // Only useful once something is ordered.
          ...((counts?.enough_ordered ?? 0) > 0 || url.status === 'enough_ordered'
            ? [
                {
                  value: 'enough_ordered' as const,
                  label: 'Enough ordered',
                  count: counts?.enough_ordered
                }
              ]
            : [])
        ]}
        value={url.status ?? 'all'}
        onChange={(tab) => void setUrl({ status: tab === 'all' ? null : tab, page: null })}
      >
        {selected.size > 0 && (
          <OrderBar selected={selected} onClear={() => setSelected(new Map())} />
        )}
        <ListFilters
          what='low stock'
          placeholder='Search name, SKU or barcode'
          search={url.q}
          active={active}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) => (
            <>
              {abilities.canViewCategories && (
                <CategoryFilter
                  value={url.category}
                  onChange={(category) => void setUrl({ category, page: null })}
                  className={cn('md:max-w-56', className)}
                />
              )}
              {abilities.canViewBrands && (
                <BrandFilter
                  withNoBrand={false}
                  value={url.brand}
                  onChange={(brand) => void setUrl({ brand, page: null })}
                  className={cn('md:max-w-48', className)}
                />
              )}
            </>
          )}
        </ListFilters>
        {results()}
      </LineTabs>
      {abilities.canEditStock && (
        <>
          <LevelPanel
            id={url.level}
            stores={stores}
            abilities={abilities}
            onClose={() => void setUrl({ level: null })}
          />
          {store && (
            <LevelsPanel
              open={url.levels !== null}
              store={store}
              onClose={() => void setUrl({ levels: null })}
            />
          )}
        </>
      )}
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError
          what='the low stock list'
          error={list.error}
          onRetry={() => void list.refetch()}
        />
      );
    }
    if (loaded && total === 0) return empty();
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <LowStockTable
            lines={lines}
            loading={list.isPending}
            withStore={store === null}
            abilities={abilities}
            selected={selected}
            onSelect={select}
            onEditLevel={({ stock_item: { id } }) => void setUrl({ level: id })}
          />
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'pack size')}
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
        {canSetLevels && <WithoutLevel n={withoutLevel} onSet={openLevels} />}
      </>
    );
  }

  function openLevels() {
    void setUrl({ levels: '1' });
  }

  function empty() {
    if (filtered) {
      return (
        <EmptyPanel
          title='No products match'
          text='Try another name, SKU or barcode, or clear the filters.'
        >
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    if (url.status) return <EmptyPanel {...EMPTY[url.status]} />;
    return (
      <>
        <EmptyPanel
          title='Nothing is running low'
          text='Every product with a reorder level has enough pieces.'
        />
        {canSetLevels && <WithoutLevel n={withoutLevel} onSet={openLevels} />}
      </>
    );
  }
}

/** These never warn, so the list can look better than it is. */
const WithoutLevel = ({ n, onSet }: { n: number; onSet: () => void }) => (
  <p className='bg-muted rounded-lg border px-3 py-2.5 text-sm'>
    <strong>
      {countOf(n, 'pack size')} {n === 1 ? 'has' : 'have'} no reorder level.
    </strong>{' '}
    {n === 1 ? 'It shows' : 'They show'} here only when sold out.{' '}
    <button type='button' className='font-medium underline underline-offset-4' onClick={onSet}>
      Set levels
    </button>
  </p>
);
