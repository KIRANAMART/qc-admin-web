'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useState } from 'react';
import { Button, Skeleton, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCityOptions } from '@/features/stores/api/use-city-options';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import { SettingProblemBanner } from '../../settings/components/setting-problem-banner';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import type { CommissionAbilities, DefaultRate, VendorRate } from '../../types';
import { useDefaultRate } from '../api/use-default-rate';
import { useVendorRates } from '../api/use-vendor-rates';
import { percentText, vendorsText } from '../lib/rate-text';
import { commissionUrlState, NEW } from '../lib/url-state';
import { DefaultRatePanel } from './default-rate-panel';
import { PayoutExample } from './payout-example';
import { RateHistoryPanel } from './rate-history-panel';
import { RateRowMenu } from './rate-row-menu';
import { RatesTable } from './rates-table';
import { RemoveRateDialog } from './remove-rate-dialog';
import { VendorRatePanel } from './vendor-rate-panel';

/** PRC-W2.3 (M08.7): one rate for all vendors, and the few that differ. */
export function CommissionPage({ abilities }: { abilities: CommissionAbilities }) {
  const [url, setUrl] = useQueryStates(commissionUrlState, { history: 'replace' });
  const defaultRate = useDefaultRate();
  const rates = useVendorRates({
    search: url.q,
    cityId: url.city,
    page: url.page,
    perPage: url.size
  });
  const cities = useCityOptions(abilities.canFilterCities).data ?? [];
  const [toRemove, setToRemove] = useState<VendorRate | null>(null);
  const [historyOf, setHistoryOf] = useState<VendorRate | null>(null);
  const { problem, ...problems } = useSettingProblem('The own rate was');

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, city: null, page: null });
  const closeRate = () => void setUrl({ rate: null });
  const add = () => void setUrl({ rate: NEW });
  const rate = defaultRate.data;
  const failed = (defaultRate.isError && !rate) || (rates.isError && !rates.data);

  return (
    <PageContainer
      pageTitle='Commission'
      pageDescription='What we keep from every item that a vendor sells.'
      pageHeaderAction={
        rate && !failed ? (
          <div className='flex flex-wrap gap-2'>
            <Button variant='outline' onClick={() => void setUrl({ history: true })}>
              Change history
            </Button>
            {abilities.canEdit && <Button onClick={add}>+ Add vendor rate</Button>}
          </div>
        ) : undefined
      }
    >
      {failed ? (
        <LoadError
          what='the commission rates'
          error={defaultRate.error ?? rates.error}
          onRetry={() => void Promise.all([defaultRate.refetch(), rates.refetch()])}
        />
      ) : !rate ? (
        <div role='status' aria-label='Loading commission' className='flex flex-col gap-4'>
          <div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
            <Skeleton className='h-32' />
            <Skeleton className='h-56' />
          </div>
          <Skeleton className='h-48' />
        </div>
      ) : (
        content(rate)
      )}
    </PageContainer>
  );

  function content(current: DefaultRate) {
    return (
      <div className='flex flex-col gap-4'>
        <SettingProblemBanner
          problem={problem}
          what='this rate'
          now=''
          loading={rates.isFetching}
          onLoad={() => void rates.refetch().then(problems.clear)}
        />
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
          <InfoCard title='Default for all vendors'>
            <div className='flex items-center justify-between gap-3'>
              <p className='flex flex-col gap-1'>
                <strong className='text-3xl'>{percentText(current.percent)}</strong>
                <span className='text-muted-foreground text-sm'>
                  of the selling price with GST, used by {vendorsText(current.vendors_on_default)}
                </span>
              </p>
              {abilities.canEdit && (
                <Button
                  type='button'
                  variant='outline'
                  aria-label='Change the default rate'
                  onClick={() => void setUrl({ edit: 'default' })}
                >
                  Change
                </Button>
              )}
            </div>
          </InfoCard>
          <PayoutExample percent={current.percent} gstPercent={current.gst_percent} />
        </div>
        <h2 className='text-lg font-semibold'>Vendors with their own rate</h2>
        {list(current)}
        <DefaultRatePanel
          open={url.edit !== null}
          rate={current}
          readOnly={!abilities.canEdit}
          onReload={async () => {
            const { data, isError } = await defaultRate.refetch();
            return isError ? null : (data ?? null);
          }}
          onClose={() => void setUrl({ edit: null })}
        />
        <VendorRatePanel
          selected={url.rate === NEW && !abilities.canEdit ? null : url.rate}
          defaultRate={current}
          readOnly={!abilities.canEdit}
          canSearchVendors={abilities.canViewVendors}
          onOpen={(vendorId) => void setUrl({ rate: vendorId })}
          onClose={closeRate}
        />
        <RateHistoryPanel
          open={url.history}
          vendor={historyOf}
          vendors={rates.data?.data ?? []}
          onClose={() => {
            setHistoryOf(null);
            void setUrl({ history: null });
          }}
        />
        {toRemove && (
          <RemoveRateDialog
            rate={toRemove}
            onRefused={problems.show}
            onClose={() => setToRemove(null)}
          />
        )}
      </div>
    );
  }

  function list({ vendors, vendors_on_default: following }: DefaultRate) {
    if (vendors === 0) {
      return (
        <EmptyPanel title='No vendors yet' text='A vendor appears when an application is approved.'>
          {abilities.canViewApplications && (
            <Link
              href='/dashboard/partners/vendors/onboarding'
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Open applications
            </Link>
          )}
        </EmptyPanel>
      );
    }
    if (following === vendors) {
      return (
        <EmptyPanel
          title='Every vendor uses the default'
          text='Add a rate when you agreed something else with a vendor.'
        >
          {abilities.canEdit && <Button onClick={add}>+ Add vendor rate</Button>}
        </EmptyPanel>
      );
    }
    const total = rates.data?.meta.total ?? 0;
    return (
      <>
        <ListFilters
          what='vendor rates'
          placeholder='Search vendor name or number'
          search={url.q}
          active={url.city === null ? 0 : 1}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) =>
            abilities.canFilterCities && (
              <FilterSelect
                label='City'
                value={url.city}
                options={cities.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={(city) => void setUrl({ city, page: null })}
                className={className}
              />
            )
          }
        </ListFilters>
        {rates.data && total === 0 ? (
          <EmptyPanel
            title='No vendors match'
            text='Only vendors with their own rate are in this list. All others pay the default.'
          >
            <Button variant='outline' onClick={clear}>
              Clear filters
            </Button>
          </EmptyPanel>
        ) : (
          <div
            className={cn(
              'flex flex-col gap-4 transition-opacity',
              rates.isPlaceholderData && 'opacity-60'
            )}
          >
            <RatesTable
              rates={rates.data?.data ?? []}
              loading={rates.isPending}
              menu={(one) => (
                <RateRowMenu
                  rate={one}
                  abilities={abilities}
                  onChange={() => void setUrl({ rate: one.vendor_id })}
                  onRemove={() => {
                    problems.clear();
                    setToRemove(one);
                  }}
                  onHistory={() => {
                    setHistoryOf(one);
                    void setUrl({ history: true });
                  }}
                />
              )}
            />
            {rates.data && (
              <ListFooter
                summary={`${vendorsText(total)} with ${total === 1 ? 'its' : 'their'} own rate`}
                total={total}
                page={url.page}
                size={url.size}
                onChange={(next) => void setUrl(next)}
              />
            )}
          </div>
        )}
      </>
    );
  }
}
