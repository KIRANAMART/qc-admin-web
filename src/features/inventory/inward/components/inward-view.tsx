'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { OwnDates } from '@/features/pricing/history/components/date-filter';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { StoreBar } from '../../shared/components/store-bar';
import { TimeFilter } from '../../shared/components/time-filter';
import { daysOf } from '../../shared/lib/days';
import { newPurchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities, Store } from '../../types';
import { useExpectedDeliveries } from '../api/use-expected-deliveries';
import { useReceiptList } from '../api/use-receipt-list';
import { useReceive } from '../hooks/use-receive';
import { inwardUrlState, RECEIPT_DAYS, RECEIPT_RANGES } from '../lib/url-state';
import { DeliveriesTable } from './deliveries-table';
import { ReceiptsTable } from './receipts-table';

export function InwardView({
  store,
  stores,
  abilities,
  onStore
}: {
  /** Null = all stores of the person. */
  store: Store | null;
  stores: Store[];
  abilities: BuyingAbilities;
  onStore: (code: string) => void;
}) {
  const [url, setUrl] = useQueryStates(inwardUrlState, { history: 'replace' });
  const { receive, starting } = useReceive();
  const done = url.tab === 'done';
  const days = daysOf(url, RECEIPT_DAYS);
  const problem = done && 'problem' in days ? days.problem : null;
  const base = { storeId: store?.id ?? null, search: url.q, page: url.page, perPage: url.size };
  const expected = useExpectedDeliveries(base, !done);
  const receipts = useReceiptList(
    { ...base, ...('problem' in days ? {} : days) },
    done && problem === null
  );
  const list = done ? receipts : expected;
  const total = list.data?.meta.total ?? 0;
  const rows = list.data?.data.length ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '';

  const pastTheEnd = loaded && rows === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, page: null });

  return (
    <div className='flex flex-col gap-4'>
      <StoreBar
        stores={stores}
        store={store}
        all='All my stores'
        onPick={(code) => {
          void setUrl({ page: null });
          onStore(code);
        }}
      />
      <LineTabs
        label='Goods inward'
        tabs={[
          {
            value: 'to_receive',
            label: 'To receive',
            count: expected.data && Number(expected.data.meta.total)
          },
          { value: 'done', label: 'Received' }
        ]}
        value={url.tab}
        onChange={(tab) => void setUrl({ tab, page: null })}
      >
        <ListFilters
          what='deliveries'
          placeholder='Search order, supplier or invoice'
          search={url.q}
          active={0}
          onSearch={onSearch}
          onClear={clear}
        >
          {done
            ? (className) => (
                <TimeFilter
                  value={url.range}
                  ranges={RECEIPT_RANGES}
                  onChange={(range) =>
                    void setUrl({
                      range: range as (typeof RECEIPT_RANGES)[number],
                      page: null,
                      from: range === 'custom' ? todayInIst() : null,
                      to: range === 'custom' ? todayInIst() : null
                    })
                  }
                  className={className}
                />
              )
            : undefined}
        </ListFilters>
        {done && url.range === 'custom' && (
          <OwnDates
            from={url.from}
            to={url.to}
            problem={problem}
            onChange={(change) => void setUrl({ ...change, page: null })}
          />
        )}
        {problem === null && results()}
      </LineTabs>
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the deliveries' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) return empty();
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          {done ? (
            <ReceiptsTable
              receipts={receipts.data?.data ?? []}
              loading={receipts.isPending}
              showStore={store === null}
            />
          ) : (
            <DeliveriesTable
              deliveries={expected.data?.data ?? []}
              loading={expected.isPending}
              showStore={store === null}
              abilities={abilities}
              starting={starting ?? null}
              onReceive={(id) => void receive(id)}
            />
          )}
        </div>
        <ListFooter
          summary={
            list.isPending
              ? 'Loading…'
              : done
                ? countOf(total, 'delivery', 'deliveries')
                : countOf(total, 'order')
          }
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  }

  function empty() {
    if (filtered) {
      return (
        <EmptyPanel
          title='No deliveries match'
          text={`Try another order or supplier${done ? ', or a longer time' : ''}.`}
        >
          <Button variant='outline' onClick={clear}>
            Clear search
          </Button>
        </EmptyPanel>
      );
    }
    return done ? (
      <EmptyPanel
        title='Nothing was received in this time'
        text='Finished deliveries show here. Choose a longer time to see older ones.'
      />
    ) : (
      <EmptyPanel
        title='Nothing to receive'
        text='Sent orders show here until all pieces came. Goods come in only with an order.'
      >
        {store && abilities.canCreateOrders && (
          <Link href={newPurchaseOrderHref(store.code, [])} className={buttonVariants()}>
            + New order
          </Link>
        )}
      </EmptyPanel>
    );
  }
}
