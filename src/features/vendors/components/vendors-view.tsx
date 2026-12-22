'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants, DataTablePagination } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCityOptions } from '@/features/stores/api/use-city-options';
import { APPLICATIONS_PATH } from '@/features/vendor-applications/lib/paths';
import { cn } from '@/lib/utils';
import { useVendorList } from '../api/use-vendor-list';
import { vendorsSummary } from '../lib/format';
import { fromRow } from '../lib/switchable';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, vendorUrlState, type VendorSort } from '../lib/url-state';
import type { SwitchableVendor, VendorAbilities, VendorListItem, VendorSwitch } from '../types';
import { ApplicationsToReviewLink } from './applications-to-review-link';
import { VendorCards } from './vendor-cards';
import { VendorFilters } from './vendor-filters';
import { VendorSwitchDialog } from './vendor-switch-dialog';
import { VendorsTable } from './vendors-table';

/** VND-W2.1 vendors list: search, three filters, sort and paging, all kept in the URL. */
export function VendorsView({ abilities }: { abilities: VendorAbilities }) {
  const [url, setUrl] = useQueryStates(vendorUrlState, { history: 'replace' });
  const [switching, setSwitching] = useState<{ vendor: SwitchableVendor; action: VendorSwitch }>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const cities = useCityOptions(abilities.canFilterCities).data ?? [];
  const list = useVendorList({
    search: url.q,
    cityId: url.city,
    deliveryMode: url.mode,
    status: url.status,
    sort: url.sort,
    direction: url.dir,
    page: url.page,
    perPage: url.size
  });

  const vendors = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const filtered =
    url.q.trim() !== '' || url.city !== null || url.mode !== null || url.status !== null;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const noVendorsAtAll = loaded && total === 0 && !filtered;

  // A shared link can point past the last page: go back to the first one.
  const pastTheEnd = loaded && vendors.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback(
    (search: string) => void setUrl({ q: search || null, page: null }),
    [setUrl]
  );
  const clearFilters = () =>
    void setUrl({ q: null, city: null, mode: null, status: null, page: null });
  const onSort = (by: VendorSort) =>
    void setUrl({
      sort: by,
      dir: url.sort === by && url.dir === 'asc' ? 'desc' : 'asc',
      page: null
    });
  const onSwitch = (vendor: VendorListItem, action: VendorSwitch) => {
    setSwitching({ vendor: fromRow(vendor), action });
    setDialogOpen(true);
  };

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='vendors' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return (
        <EmptyPanel title='No vendors match' text='Try another name or clear the filters.'>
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
            <VendorsTable
              vendors={vendors}
              loading={list.isPending}
              sort={{ by: url.sort, direction: url.dir }}
              onSort={onSort}
              abilities={abilities}
              onSwitch={onSwitch}
            />
          </div>
          <div className='md:hidden'>
            <VendorCards
              vendors={vendors}
              loading={list.isPending}
              abilities={abilities}
              onSwitch={onSwitch}
            />
          </div>
        </div>
        <p className='text-muted-foreground text-sm' aria-live='polite'>
          {list.isPending ? 'Loading…' : vendorsSummary(total, url.status)}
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
      pageTitle='Vendors'
      pageDescription='Shops that sell with us, and whether they can take orders.'
      pageHeaderAction={
        abilities.canViewApplications && !noVendorsAtAll ? <ApplicationsToReviewLink /> : undefined
      }
    >
      {noVendorsAtAll ? (
        <EmptyPanel
          title='No vendors yet'
          text='A vendor appears here when an application is approved.'
        >
          {abilities.canViewApplications && (
            <Link href={APPLICATIONS_PATH} className={buttonVariants()}>
              Review applications
            </Link>
          )}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col gap-4'>
          <VendorFilters
            search={url.q}
            values={{ city: url.city, mode: url.mode, status: url.status }}
            cities={abilities.canFilterCities ? cities : null}
            onSearch={onSearch}
            onChange={(change) => void setUrl({ ...change, page: null })}
            onClear={clearFilters}
          />
          {results()}
        </div>
      )}
      {switching && (
        <VendorSwitchDialog {...switching} open={dialogOpen} onOpenChange={setDialogOpen} />
      )}
    </PageContainer>
  );
}
