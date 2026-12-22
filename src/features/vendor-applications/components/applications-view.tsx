'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect } from 'react';
import {
  Button,
  DataTablePagination,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCityOptions } from '@/features/stores/api/use-city-options';
import { cn } from '@/lib/utils';
import { useVendorApplicationList } from '../api/use-vendor-application-list';
import {
  applicationUrlState,
  DEFAULT_PAGE_SIZE,
  defaultDirection,
  PAGE_SIZES,
  STATUS_TABS,
  TAB_LABELS,
  type StatusTab
} from '../lib/url-state';
import type { ApplicationAbilities } from '../types';
import { ApplicationCards } from './application-cards';
import { ApplicationFilters } from './application-filters';
import { ApplicationsTable } from './applications-table';

const EMPTY_TABS: Record<StatusTab, { title: string; text: string }> = {
  submitted: {
    title: 'Nothing to review',
    text: 'All submitted applications have a decision. New ones appear here, oldest first.'
  },
  changes_requested: {
    title: 'No open change requests',
    text: 'Applications that wait for the vendor appear here.'
  },
  approved: { title: 'No approved applications', text: 'Businesses you approve appear here.' },
  rejected: { title: 'No rejected applications', text: 'Applications you reject appear here.' },
  all: { title: 'No applications', text: 'Every application except drafts appears here.' }
};

/** VND-W1.1 vendor applications: status tabs, search, two filters and paging, all kept in the URL. */
export function ApplicationsView({ abilities }: { abilities: ApplicationAbilities }) {
  const [url, setUrl] = useQueryStates(applicationUrlState, { history: 'replace' });
  const cities = useCityOptions(abilities.canFilterCities).data ?? [];
  const direction = url.dir ?? defaultDirection(url.status);
  const list = useVendorApplicationList({
    tab: url.status,
    search: url.q,
    cityId: url.city,
    deliveryMode: url.mode,
    direction,
    page: url.page,
    perPage: url.size
  });

  const applications = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const counts = list.data?.meta.status_counts;
  const filtered = url.q.trim() !== '' || url.city !== null || url.mode !== null;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  // A shared link can point past the last page: go back to the first one.
  const pastTheEnd = loaded && applications.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback(
    (search: string) => void setUrl({ q: search || null, page: null }),
    [setUrl]
  );
  // The status tab stays.
  const clearFilters = () => void setUrl({ q: null, city: null, mode: null, page: null });

  const results = () => {
    if (list.isError && !list.data) {
      return (
        <LoadError what='applications' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) {
      return filtered ? (
        <EmptyPanel title='No applications match' text='Try another name or clear the filters.'>
          <Button variant='outline' onClick={clearFilters}>
            Clear filters
          </Button>
        </EmptyPanel>
      ) : (
        <EmptyPanel {...EMPTY_TABS[url.status]} />
      );
    }
    const showPager = total > url.size || url.size !== DEFAULT_PAGE_SIZE;
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <ApplicationsTable
              applications={applications}
              loading={list.isPending}
              direction={direction}
              onSort={() => void setUrl({ dir: direction === 'asc' ? 'desc' : 'asc', page: null })}
            />
          </div>
          <div className='md:hidden'>
            <ApplicationCards applications={applications} loading={list.isPending} />
          </div>
        </div>
        <p className='text-muted-foreground text-sm' aria-live='polite'>
          {list.isPending
            ? 'Loading…'
            : `${total} ${total === 1 ? 'application' : 'applications'}, ${direction === 'asc' ? 'oldest' : 'newest'} first`}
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
      pageTitle='Vendor applications'
      pageDescription='Businesses that want to sell with us. Check their documents and decide.'
    >
      {counts?.all === 0 && !filtered ? (
        <EmptyPanel
          title='No applications yet'
          text='When a business applies on the vendor portal, it shows up here.'
        />
      ) : (
        <Tabs
          value={url.status}
          onValueChange={(status: StatusTab) => void setUrl({ status, dir: null, page: null })}
          className='gap-4'
        >
          {/* The padding keeps the line under the open tab inside the scroller. */}
          <div className='-mb-1 overflow-x-auto border-b pb-1'>
            <TabsList variant='line' aria-label='Status'>
              {STATUS_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {TAB_LABELS[tab]}
                  {counts && <span className='tabular-nums'>{counts[tab]}</span>}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value={url.status} className='flex flex-col gap-4'>
            <ApplicationFilters
              search={url.q}
              values={{ city: url.city, mode: url.mode }}
              cities={abilities.canFilterCities ? cities : null}
              onSearch={onSearch}
              onChange={(change) => void setUrl({ ...change, page: null })}
              onClear={clearFilters}
            />
            {results()}
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}
