'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { BrandFilter } from '@/features/products/components/brand-filter';
import { CategoryFilter } from '@/features/products/components/category-filter';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { AdjustPanel } from '../../adjustments/components/adjust-panel';
import { StoreBar } from '../../shared/components/store-bar';
import { adjustmentsHref, countsHref } from '../../shared/lib/paths';
import { stockName } from '../../shared/lib/text';
import type { Adjustment, InventoryAbilities, StockItem, Store } from '../../types';
import { useStockList } from '../api/use-stock-list';
import {
  NO_PANEL,
  STOCK_PAGE_SIZES,
  stockUrlState,
  type StockSort,
  type StockTab
} from '../lib/url-state';
import { LevelPanel } from './level-panel';
import { ReservedPanel } from './reserved-panel';
import { StockCards } from './stock-cards';
import type { StockActions } from './stock-row-menu';
import { StockTable } from './stock-table';
import { StopKeepingDialog } from './stop-keeping-dialog';

const TABS: { value: StockTab | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Low' },
  { value: 'out', label: 'Out of stock' }
];

const EMPTY: Record<StockTab, { title: string; text: string }> = {
  low: {
    title: 'Nothing is running low',
    text: 'Every product with a reorder level has enough pieces.'
  },
  out: {
    title: 'Nothing is out of stock',
    text: 'Customers can order every product of this store.'
  }
};

/** The stock of one store: tabs, search, filters and rows, all kept in the URL. */
export function StockView({
  store,
  stores,
  abilities,
  onStore
}: {
  store: Store;
  stores: Store[];
  abilities: InventoryAbilities;
  onStore: (code: string) => void;
}) {
  const [url, setUrl] = useQueryStates(stockUrlState, { history: 'replace' });
  const list = useStockList({
    storeId: store.id,
    status: url.status,
    search: url.q,
    categoryId: url.category,
    brandId: url.brand,
    sort: url.sort,
    page: url.page,
    perPage: url.size
  });
  const [waiting, setWaiting] = useState<Adjustment | null>(null);
  const [toStop, setToStop] = useState<StockItem | null>(null);

  const items = list.data?.data ?? [];
  const counts = list.data?.meta.status_counts;
  const total = list.data?.meta.total ?? 0;
  const active = [url.category, url.brand].filter((value) => value !== null).length;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '' || active > 0;
  const nothingAtAll = loaded && total === 0 && !filtered && url.status === null;

  const pastTheEnd = loaded && items.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, category: null, brand: null, page: null });
  const closePanel = () => void setUrl(NO_PANEL);

  const actions: StockActions = {
    onAdjust: ({ id }) => void setUrl({ ...NO_PANEL, adjust: id }),
    onSetLevel: ({ id }) => void setUrl({ ...NO_PANEL, level: id }),
    onShowReserved: ({ id }) => void setUrl({ ...NO_PANEL, reserved: id }),
    onStopKeeping: setToStop
  };
  const rows = { items, loading: list.isPending, abilities, actions };

  return (
    <div className='flex flex-col gap-4'>
      {waiting && (
        <AuthBanner tone='info'>
          <p>
            <strong>
              {countOf(Math.abs(waiting.quantity), 'piece')} of{' '}
              {stockName(waiting.stock_item.pack_size)} wait for approval.
            </strong>{' '}
            {waiting.quantity < 0 && 'They are not sold until then. '}
            {abilities.canViewAdjustments && (
              <Link
                href={adjustmentsHref({ store: store.code, id: waiting.number })}
                className='font-medium underline underline-offset-4'
              >
                Open adjustment
              </Link>
            )}
          </p>
        </AuthBanner>
      )}
      <StoreBar
        stores={stores}
        store={store}
        onPick={(code) => {
          void setUrl({ page: null, ...NO_PANEL });
          onStore(code);
        }}
      />
      {nothingAtAll ? (
        <EmptyPanel
          title='No stock in this store yet'
          text='Receive the first goods, or count what is already on the shelves.'
        >
          {abilities.canStartCounts && (
            <Link href={countsHref({ store: store.code, start: '1' })} className={buttonVariants()}>
              Count the store
            </Link>
          )}
        </EmptyPanel>
      ) : (
        <LineTabs
          label='Stock'
          tabs={TABS.map((tab) => ({ ...tab, count: counts?.[tab.value] }))}
          value={url.status ?? 'all'}
          onChange={(tab) => void setUrl({ status: tab === 'all' ? null : tab, page: null })}
        >
          <ListFilters
            what='stock'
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
                <FilterSelect
                  label='Sort'
                  value={url.sort === 'name' ? null : url.sort}
                  options={[
                    { value: 'available', label: 'Least available' },
                    { value: 'changed', label: 'Changed last' }
                  ]}
                  onChange={(sort) => void setUrl({ sort, page: null })}
                  className={cn(className, 'md:hidden')}
                />
              </>
            )}
          </ListFilters>
          {results()}
        </LineTabs>
      )}
      <ReservedPanel id={url.reserved} abilities={abilities} onClose={closePanel} />
      {abilities.canEditStock && (
        <LevelPanel id={url.level} stores={stores} abilities={abilities} onClose={closePanel} />
      )}
      {abilities.canAdjust && (
        <AdjustPanel
          id={url.adjust}
          store={store}
          abilities={abilities}
          onPick={(id) => void setUrl({ adjust: id })}
          onWaiting={setWaiting}
          onClose={closePanel}
        />
      )}
      <StopKeepingDialog item={toStop} onClose={() => setToStop(null)} />
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return <LoadError what='the stock' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return filtered ? (
        <EmptyPanel
          title='No products match'
          text='Try another name, SKU or barcode, or clear the filters.'
        >
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      ) : (
        <EmptyPanel {...EMPTY[url.status ?? 'low']} />
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <StockTable
              {...rows}
              sort={url.sort}
              onSort={(sort: StockSort) => void setUrl({ sort, page: null })}
            />
          </div>
          <div className='md:hidden'>
            <StockCards {...rows} />
          </div>
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'pack size')}
          total={total}
          page={url.page}
          size={url.size}
          sizes={STOCK_PAGE_SIZES}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  }
}
