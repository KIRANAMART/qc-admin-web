'use client';

import { useQueryStates } from 'nuqs';
import { useCallback } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { CursorButtons } from '@/features/pricing/history/components/cursor-buttons';
import { OwnDates } from '@/features/pricing/history/components/date-filter';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { StoreBar } from '../../shared/components/store-bar';
import { TimeFilter } from '../../shared/components/time-filter';
import { daysOf } from '../../shared/lib/days';
import type { InventoryAbilities, Store } from '../../types';
import { useStockItem } from '../../stock/api/use-stock-item';
import { useMovementList } from '../api/use-movement-list';
import { usePeopleSeen } from '../hooks/use-people-seen';
import {
  LEDGER_DAYS,
  LEDGER_RANGES,
  ledgerUrlState,
  PRODUCT_DAYS,
  PRODUCT_RANGES,
  rangeOf
} from '../lib/url-state';
import { MovementPanel } from './movement-panel';
import { MovementsTable } from './movements-table';
import { ProductHeader } from './product-header';
import { TypeFilter } from './type-filter';

export function LedgerView({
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
  const [url, setUrl] = useQueryStates(ledgerUrlState, { history: 'replace' });
  const oneProduct = url.product !== null;
  const product = useStockItem(url.product);
  const stock = product.data?.stock_item;
  // A link can name a product of another store: then that store counts.
  const storeId = stock?.store.id ?? store.id;
  const shownStore = stores.find((one) => one.id === storeId) ?? store;
  const range = rangeOf(url.range, oneProduct);
  const days = daysOf({ ...url, range }, oneProduct ? PRODUCT_DAYS : LEDGER_DAYS);
  const problem = 'problem' in days ? days.problem : null;
  const list = useMovementList(
    {
      storeId,
      packSizeId: stock?.pack_size?.id,
      types: url.type,
      search: url.q,
      actorId: url.by,
      ...('problem' in days ? {} : days),
      cursor: url.cursor
    },
    problem === null && (!oneProduct || stock !== undefined)
  );
  const movements = list.data?.data ?? [];
  const people = usePeopleSeen(movements);
  const active = [url.type.length > 0, url.by !== null].filter(Boolean).length;
  const filtered = url.q.trim() !== '' || active > 0;

  const onSearch = useCallback(
    (q: string) => void setUrl({ q: q || null, cursor: null }),
    [setUrl]
  );
  const clear = () => void setUrl({ q: null, type: null, by: null, cursor: null });
  const showAll = () =>
    void setUrl({ product: null, range: null, from: null, to: null, cursor: null });

  return (
    <div className='flex flex-col gap-4'>
      <StoreBar
        stores={stores}
        store={shownStore}
        onPick={(code) => {
          // Another store has another stock item for the same product.
          void setUrl({ product: null, cursor: null, id: null, by: null });
          onStore(code);
        }}
      />
      {oneProduct && !product.isError && <ProductHeader stock={stock} onShowAll={showAll} />}
      {product.isError ? (
        productProblem()
      ) : (
        <>
          <ListFilters
            what='movements'
            placeholder={oneProduct ? 'Search number, like AD-000214' : 'Search product or number'}
            search={url.q}
            active={active}
            onSearch={onSearch}
            onClear={clear}
          >
            {(className) => (
              <>
                <TypeFilter
                  value={url.type}
                  onChange={(type) =>
                    void setUrl({ type: type.length > 0 ? type : null, cursor: null })
                  }
                  className={className}
                />
                <TimeFilter
                  value={range}
                  ranges={oneProduct ? PRODUCT_RANGES : LEDGER_RANGES}
                  onChange={(next) =>
                    void setUrl({
                      range: next,
                      cursor: null,
                      from: next === 'custom' ? todayInIst() : null,
                      to: next === 'custom' ? todayInIst() : null
                    })
                  }
                  className={className}
                />
                <FilterSelect
                  label='By'
                  value={url.by}
                  options={people.map(({ id, name }) => ({ value: id, label: name }))}
                  onChange={(by) => void setUrl({ by, cursor: null })}
                  className={className}
                />
              </>
            )}
          </ListFilters>
          {range === 'custom' && (
            <OwnDates
              from={url.from}
              to={url.to}
              problem={problem}
              onChange={(change) => void setUrl({ ...change, cursor: null })}
            />
          )}
          {problem === null && results()}
        </>
      )}
      <MovementPanel id={url.id} abilities={abilities} onClose={() => void setUrl({ id: null })} />
    </div>
  );

  function productProblem() {
    const missing = product.error instanceof ApiError && product.error.status === 404;
    return missing ? (
      <EmptyPanel
        title='Product not found'
        text='The link is wrong, or this store is not in your cities.'
      >
        <Button variant='outline' onClick={showAll}>
          Show all products
        </Button>
      </EmptyPanel>
    ) : (
      <LoadError what='this product' error={product.error} onRetry={() => void product.refetch()} />
    );
  }

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the movements' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (list.data && !list.isPlaceholderData && movements.length === 0) {
      return filtered ? (
        <EmptyPanel title='No movements match' text='Choose a longer time or another kind.'>
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      ) : (
        <EmptyPanel
          title='No movements in this time'
          text='Every piece that comes in or goes out of this store shows here. Choose a longer time to see older ones.'
        />
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <MovementsTable
            movements={movements}
            loading={!list.data}
            withProduct={!oneProduct}
            abilities={abilities}
            onOpen={({ id }) => void setUrl({ id }, { history: 'push' })}
          />
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p className='text-muted-foreground text-sm' aria-live='polite'>
            {list.data
              ? `${countOf(movements.length, 'movement')} on this page, newest first`
              : 'Loading…'}
          </p>
          <CursorButtons
            meta={list.data?.meta}
            onMove={(cursor) => void setUrl({ cursor }, { history: 'push' })}
          />
        </div>
      </>
    );
  }
}
