'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants, DataTablePagination } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useCityOptions } from '../api/use-city-options';
import { useStoreList } from '../api/use-store-list';
import { storesSummary } from '../lib/format';
import { NEW_STORE_PATH } from '../lib/paths';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, storeUrlState, type StoreSort } from '../lib/url-state';
import type { StoreAbilities, StoreListItem, SwitchAction } from '../types';
import { StoreCards } from './store-cards';
import { StoreFilters } from './store-filters';
import { StoreSwitchDialog } from './store-switch-dialog';
import { StoresTable } from './stores-table';

/** STR-W2.1 dark stores list: search, three filters, sort and paging, all kept in the URL. */
export function StoresView({ abilities }: { abilities: StoreAbilities }) {
  const [url, setUrl] = useQueryStates(storeUrlState, { history: 'replace' });
  const [switching, setSwitching] = useState<{ store: StoreListItem; action: SwitchAction }>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const cities = useCityOptions(abilities.canListCities).data ?? [];
  const showCities = abilities.canListCities && (abilities.allCities || cities.length > 1);
  const list = useStoreList({
    search: url.q,
    cityId: url.city,
    type: url.type,
    status: url.status,
    sort: url.sort,
    direction: url.dir,
    page: url.page,
    perPage: url.size
  });

  const stores = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const filtered =
    url.q.trim() !== '' || url.city !== null || url.type !== null || url.status !== null;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const noStoresAtAll = loaded && total === 0 && !filtered;

  // A shared link can point past the last page: go back to the first one.
  const pastTheEnd = loaded && stores.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback(
    (search: string) => void setUrl({ q: search || null, page: null }),
    [setUrl]
  );
  const clearFilters = () =>
    void setUrl({ q: null, city: null, type: null, status: null, page: null });
  const onSort = (by: StoreSort) =>
    void setUrl({
      sort: by,
      dir: url.sort === by && url.dir === 'asc' ? 'desc' : 'asc',
      page: null
    });
  const onSwitch = (store: StoreListItem, action: SwitchAction) => {
    setSwitching({ store, action });
    setDialogOpen(true);
  };

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='stores' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return (
        <EmptyPanel title='No stores match' text='Try another name or clear the filters.'>
          <Button variant='outline' onClick={clearFilters}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    const showPager = total > url.size || url.size !== DEFAULT_PAGE_SIZE;
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <StoresTable
              stores={stores}
              loading={list.isPending}
              sort={{ by: url.sort, direction: url.dir }}
              onSort={onSort}
              abilities={abilities}
              onSwitch={onSwitch}
            />
          </div>
          <div className='md:hidden'>
            <StoreCards stores={stores} loading={list.isPending} />
          </div>
        </div>
        <p className='text-muted-foreground text-sm' aria-live='polite'>
          {list.isPending ? 'Loading…' : storesSummary(total, list.data?.meta.status_counts)}
        </p>
        {showPager && (
          <DataTablePagination
            query={{
              pageIndex: url.page - 1,
              pageSize: url.size,
              sort: null,
              search: url.q,
              filters: {}
            }}
            rowCount={total}
            pageSizeOptions={PAGE_SIZES}
            onQueryChange={(next) => void setUrl({ page: next.pageIndex + 1, size: next.pageSize })}
          />
        )}
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Dark stores'
      pageDescription='Every store, where it is, and whether it takes orders.'
      pageHeaderAction={
        abilities.canCreate && !noStoresAtAll ? <AddStoreLink label='+ Add store' /> : undefined
      }
    >
      {noStoresAtAll ? (
        abilities.canCreate ? (
          <EmptyPanel
            title='No dark stores yet'
            text='Add your first store. It stays in Setup until it has a service area and timings.'
          >
            <AddStoreLink label='Add your first store' />
          </EmptyPanel>
        ) : (
          <EmptyPanel
            title='No stores to show'
            text='You see the stores in your access. Ask an admin if one is missing.'
          />
        )
      ) : (
        <div className='flex flex-col gap-4'>
          <StoreFilters
            search={url.q}
            values={{ city: url.city, type: url.type, status: url.status }}
            cities={showCities ? cities : null}
            onSearch={onSearch}
            onChange={(change) => void setUrl({ ...change, page: null })}
            onClear={clearFilters}
          />
          {results()}
        </div>
      )}
      {switching && (
        <StoreSwitchDialog
          store={switching.store}
          action={switching.action}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </PageContainer>
  );
}

function AddStoreLink({ label }: { label: string }) {
  return (
    <Link
      href={NEW_STORE_PATH}
      data-mobile-full=''
      className={cn(buttonVariants(), 'max-md:w-full')}
    >
      {label}
    </Link>
  );
}
