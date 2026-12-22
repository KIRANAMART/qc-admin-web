'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, type ReactNode } from 'react';
import { Button, buttonVariants, DataTablePagination } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useCityList } from '../api/use-city-list';
import { citiesSummary } from '../lib/format';
import { NEW_CITY_PATH } from '../lib/paths';
import { cityUrlState, DEFAULT_PAGE_SIZE, PAGE_SIZES, type CitySort } from '../lib/url-state';
import type { CityAbilities, CityStatus } from '../types';
import { CitiesTable } from './cities-table';
import { CityCards } from './city-cards';
import { CityFilters } from './city-filters';

/** STR-W1.1 cities list: search, status filter, sort and paging, all kept in the URL. */
export function CitiesView({ abilities }: { abilities: CityAbilities }) {
  const [url, setUrl] = useQueryStates(cityUrlState, { history: 'replace' });
  const list = useCityList({
    search: url.q,
    status: url.status,
    sort: url.sort,
    direction: url.dir,
    page: url.page,
    perPage: url.size
  });

  const cities = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const filtered = url.q.trim() !== '' || url.status !== null;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const noCitiesAtAll = loaded && total === 0 && !filtered;

  // A shared link can point past the last page: go back to the first one.
  const pastTheEnd = loaded && cities.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback(
    (search: string) => void setUrl({ q: search || null, page: null }),
    [setUrl]
  );
  const onStatus = (status: CityStatus | null) => void setUrl({ status, page: null });
  const clearFilters = () => void setUrl({ q: null, status: null, page: null });
  const onSort = (by: CitySort) =>
    void setUrl({
      sort: by,
      dir: url.sort === by && url.dir === 'asc' ? 'desc' : 'asc',
      page: null
    });

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='cities' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return (
        <Empty title='No cities match' text='Try another name or clear the filters.'>
          <Button variant='outline' onClick={clearFilters}>
            Clear filters
          </Button>
        </Empty>
      );
    }
    const showPager = total > url.size || url.size !== DEFAULT_PAGE_SIZE;
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <CitiesTable
              cities={cities}
              loading={list.isPending}
              sort={{ by: url.sort, direction: url.dir }}
              onSort={onSort}
              abilities={abilities}
            />
          </div>
          <div className='md:hidden'>
            <CityCards cities={cities} loading={list.isPending} canEdit={abilities.canEdit} />
          </div>
        </div>
        {showPager ? (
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
        ) : (
          <p className='text-muted-foreground text-sm' aria-live='polite'>
            {list.isPending ? 'Loading…' : citiesSummary(cities, total)}
          </p>
        )}
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Cities'
      pageDescription='Where KiranaMart delivers, and which cities take orders now.'
      pageHeaderAction={
        abilities.canCreate && !noCitiesAtAll ? <AddCityLink label='+ Add city' /> : undefined
      }
    >
      {noCitiesAtAll ? (
        abilities.canCreate ? (
          <Empty
            title='No cities yet'
            text='Add your first city. It starts as Coming soon and goes live once it has a store ready to take orders.'
          >
            <AddCityLink label='Add your first city' />
          </Empty>
        ) : (
          <Empty
            title='No cities to show'
            text='You see the cities in your access. Ask an admin if one is missing.'
          />
        )
      ) : (
        <div className='flex flex-col gap-4'>
          <CityFilters
            search={url.q}
            status={url.status}
            onSearch={onSearch}
            onStatus={onStatus}
            onClear={clearFilters}
          />
          {results()}
        </div>
      )}
    </PageContainer>
  );
}

function AddCityLink({ label }: { label: string }) {
  return (
    <Link
      href={NEW_CITY_PATH}
      data-mobile-full=''
      className={cn(buttonVariants(), 'max-md:w-full')}
    >
      {label}
    </Link>
  );
}

function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className='flex flex-col items-center gap-3 rounded-lg border border-dashed p-10 text-center'>
      <h2 className='text-lg font-semibold'>{title}</h2>
      <p className='text-muted-foreground max-w-md text-sm'>{text}</p>
      {children}
    </div>
  );
}
