'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { OwnDates } from '@/features/pricing/history/components/date-filter';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { LoadError } from '@/features/staff-users/components/load-error';
import type { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { StoreBar } from '../../shared/components/store-bar';
import { TimeFilter } from '../../shared/components/time-filter';
import { daysOf, type Days } from '../../shared/lib/days';
import { newPurchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities, PurchaseOrderTab, Store } from '../../types';
import { useOrderList } from '../api/use-order-list';
import { looksBack, ORDER_DAYS, ORDER_RANGES, ORDER_TABS, ordersUrlState } from '../lib/url-state';
import { OrderDialogs, type OrderQuestion } from './order-dialogs';
import { OrderRefused } from './order-refused';
import { OrderRowMenu } from './order-row-menu';
import { OrdersTable } from './orders-table';
import { SupplierFilter } from './supplier-filter';

const TAB_LABELS: Record<PurchaseOrderTab, string> = {
  open: 'Open',
  to_approve: 'To approve',
  late: 'Late',
  closed: 'Closed',
  all: 'All'
};

const EMPTY: Record<Exclude<PurchaseOrderTab, 'all'>, { title: string; text: string }> = {
  open: { title: 'No open orders', text: 'Everything that was ordered came. Look in All.' },
  to_approve: {
    title: 'Nothing waits for approval',
    text: 'Large orders show here until a city head or an admin approves them.'
  },
  late: { title: 'Nothing is late', text: 'Every delivery that was due has come.' },
  closed: {
    title: 'No closed orders in this time',
    text: 'Orders show here once all pieces came, or somebody closed or cancelled them.'
  }
};

export function OrdersView({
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
  const [url, setUrl] = useQueryStates(ordersUrlState, { history: 'replace' });
  const [asked, setAsked] = useState<OrderQuestion | null>(null);
  const [refused, setRefused] = useState<ApiError | null>(null);
  const days: Days | null = looksBack(url.status) ? daysOf(url, ORDER_DAYS) : null;
  const problem = days && 'problem' in days ? days.problem : null;
  const list = useOrderList(
    {
      tab: url.status,
      storeId: store?.id ?? null,
      supplierId: url.supplier,
      search: url.q,
      ...(days && 'problem' in days ? {} : days),
      page: url.page,
      perPage: url.size
    },
    problem === null
  );
  const orders = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const counts = list.data?.meta.counts;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '' || url.supplier !== null;

  const pastTheEnd = loaded && orders.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, supplier: null, page: null });

  return (
    <div className='flex flex-col gap-4'>
      {refused && <OrderRefused error={refused} canOpenReceipts={abilities.canViewReceipts} />}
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
        label='Purchase orders'
        tabs={ORDER_TABS.map((value) => ({
          value,
          label: TAB_LABELS[value],
          count: counts && Number(counts[value])
        }))}
        value={url.status}
        onChange={(status) => void setUrl({ status, page: null })}
      >
        <ListFilters
          what='orders'
          placeholder='Search number, supplier or product'
          search={url.q}
          active={url.supplier ? 1 : 0}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) => (
            <>
              {abilities.canViewSuppliers && (
                <SupplierFilter
                  value={url.supplier}
                  onChange={(supplier) => void setUrl({ supplier, page: null })}
                  className={className}
                />
              )}
              {looksBack(url.status) && (
                <TimeFilter
                  value={url.range}
                  ranges={ORDER_RANGES}
                  onChange={(range) =>
                    void setUrl({
                      range: range as (typeof ORDER_RANGES)[number],
                      page: null,
                      from: range === 'custom' ? todayInIst() : null,
                      to: range === 'custom' ? todayInIst() : null
                    })
                  }
                  className={className}
                />
              )}
            </>
          )}
        </ListFilters>
        {url.range === 'custom' && looksBack(url.status) && (
          <OwnDates
            from={url.from}
            to={url.to}
            problem={problem}
            onChange={(change) => void setUrl({ ...change, page: null })}
          />
        )}
        {problem === null && results()}
      </LineTabs>
      <OrderDialogs
        key={asked && `${asked.what}-${asked.order.id}`}
        asked={asked}
        onRefused={setRefused}
        onClose={() => setAsked(null)}
      />
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return <LoadError what='the orders' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) return empty();
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <OrdersTable
            orders={orders}
            loading={list.isPending}
            showStore={store === null}
            menu={(order) => (
              <OrderRowMenu
                order={order}
                abilities={abilities}
                onAsk={(what) => {
                  setRefused(null);
                  setAsked({ what, order });
                }}
              />
            )}
          />
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'order')}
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
          title='No orders match'
          text='Try another number, supplier or product, or a longer time.'
        >
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    // Nothing in any tab: a new store.
    if (url.status !== 'all' && Number(counts?.all) > 0)
      return <EmptyPanel {...EMPTY[url.status]} />;
    return (
      <EmptyPanel
        title='No orders yet'
        text='Order goods from a supplier for this store. The low stock list helps you to choose.'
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
