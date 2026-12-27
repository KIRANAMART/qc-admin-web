'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect } from 'react';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { CategoryFilter } from '@/features/products/components/category-filter';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useRequestList } from '../api/use-request-list';
import { MATCH_LABELS } from '../lib/labels';
import {
  defaultDirection,
  FILTER_MATCH,
  MATCH_FILTERS,
  REQUEST_TABS,
  requestUrlState,
  TAB_LABELS,
  TAB_STATUS,
  type RequestTab
} from '../lib/url-state';
import type { RequestAbilities } from '../types';
import { RequestCards } from './request-cards';
import { RequestsTable } from './requests-table';

const EMPTY_TABS: Record<RequestTab, { title: string; text: string }> = {
  to_review: {
    title: 'Nothing to review',
    text: 'Every request has a decision. New ones appear here, oldest first.'
  },
  approved: { title: 'No approved requests', text: 'Products you approve appear here.' },
  rejected: { title: 'No rejected requests', text: 'Requests you reject appear here.' },
  all: { title: 'No requests', text: 'Every request appears here.' }
};
const MATCH_OPTIONS = MATCH_FILTERS.map((value) => ({
  value,
  label: MATCH_LABELS[FILTER_MATCH[value]]
}));

/** CAT-W3.1 product requests of vendors: tabs, search, two filters and paging, all in the URL. */
export function RequestsView({ abilities }: { abilities: RequestAbilities }) {
  const [url, setUrl] = useQueryStates(requestUrlState, { history: 'replace' });
  const direction = url.dir ?? defaultDirection(url.status);
  const list = useRequestList({
    tab: url.status,
    search: url.q,
    categoryId: url.category,
    match: url.match,
    direction,
    page: url.page,
    perPage: url.size
  });

  const requests = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const counts = list.data?.meta.status_counts;
  const active = [url.category, url.match].filter((value) => value !== null).length;
  const filtered = url.q.trim() !== '' || active > 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  // A shared link, or the last decision of a page, can point past the end.
  const pastTheEnd = loaded && requests.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  // The tab stays.
  const clear = () => void setUrl({ q: null, category: null, match: null, page: null });

  const results = () => {
    if (list.isError && !list.data) {
      return (
        <LoadError what='product requests' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) {
      return filtered ? (
        <EmptyPanel title='No requests match' text='Try another name or clear the filters.'>
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      ) : (
        <EmptyPanel {...EMPTY_TABS[url.status]} />
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <RequestsTable
              requests={requests}
              loading={list.isPending}
              direction={direction}
              onSort={() => void setUrl({ dir: direction === 'asc' ? 'desc' : 'asc', page: null })}
            />
          </div>
          <div className='md:hidden'>
            <RequestCards requests={requests} loading={list.isPending} />
          </div>
        </div>
        <ListFooter
          summary={
            list.isPending
              ? 'Loading…'
              : `${countOf(total, 'request')}, ${direction === 'asc' ? 'oldest' : 'newest'} first`
          }
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Product requests'
      pageDescription="Products vendors want to sell that they can't find in the catalog."
    >
      {counts?.all === 0 && !filtered ? (
        <EmptyPanel
          title='No product requests yet'
          text="When a vendor can't find a product in the catalog, they send it in here for approval."
        />
      ) : (
        <Tabs
          value={url.status}
          onValueChange={(status: RequestTab) => void setUrl({ status, dir: null, page: null })}
          className='gap-4'
        >
          {/* The padding keeps the line under the open tab inside the scroller. */}
          <div className='-mb-1 overflow-x-auto border-b pb-1'>
            <TabsList variant='line' aria-label='Status'>
              {REQUEST_TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {TAB_LABELS[tab]}{' '}
                  {counts && (
                    <span className='tabular-nums'>{counts[TAB_STATUS[tab] ?? 'all']}</span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value={url.status} className='flex flex-col gap-4'>
            <ListFilters
              what='requests'
              placeholder='Search product, barcode, number or vendor'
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
                  <FilterSelect
                    label='In catalog'
                    value={url.match}
                    options={MATCH_OPTIONS}
                    onChange={(match) => void setUrl({ match, page: null })}
                    className={className}
                  />
                </>
              )}
            </ListFilters>
            {results()}
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}
