'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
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
import { daysOf, type Days } from '../../shared/lib/days';
import type { InventoryAbilities, Store } from '../../types';
import { useAdjustmentList } from '../api/use-adjustment-list';
import { REASON_LABELS, REASONS } from '../lib/reasons';
import { ADJUSTMENT_DAYS, ADJUSTMENT_RANGES, adjustmentUrlState } from '../lib/url-state';
import { AdjustPanel } from './adjust-panel';
import { AdjustmentPanel } from './adjustment-panel';
import { AdjustmentsTable } from './adjustments-table';

export function AdjustmentsView({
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
  const [url, setUrl] = useQueryStates(adjustmentUrlState, { history: 'replace' });
  const waiting = url.status === 'waiting';
  // Those that wait are shown whatever their age.
  const days: Days | null = waiting ? null : daysOf(url, ADJUSTMENT_DAYS);
  const problem = days && 'problem' in days ? days.problem : null;
  const list = useAdjustmentList(
    {
      storeId: store.id,
      status: url.status,
      reason: url.reason,
      search: url.q,
      ...(days && 'problem' in days ? {} : days),
      page: url.page,
      perPage: url.size
    },
    problem === null
  );
  const adjustments = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const counts = list.data?.meta.status_counts;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '' || url.reason !== null;

  const pastTheEnd = loaded && adjustments.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, reason: null, page: null });

  return (
    <div className='flex flex-col gap-4'>
      <StoreBar
        stores={stores}
        store={store}
        onPick={(code) => {
          void setUrl({ page: null, id: null, adjust: null });
          onStore(code);
        }}
      />
      <LineTabs
        label='Adjustments'
        tabs={[
          { value: 'all', label: 'All', count: counts && Number(counts.all) },
          { value: 'waiting', label: 'Waiting', count: counts && Number(counts.waiting) }
        ]}
        value={url.status ?? 'all'}
        onChange={(tab) => void setUrl({ status: tab === 'waiting' ? tab : null, page: null })}
      >
        <ListFilters
          what='adjustments'
          placeholder='Search product or number'
          search={url.q}
          active={url.reason ? 1 : 0}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) => (
            <>
              <FilterSelect
                label='Why'
                value={url.reason}
                options={REASONS.map((value) => ({ value, label: REASON_LABELS[value] }))}
                onChange={(reason) => void setUrl({ reason, page: null })}
                className={className}
              />
              {!waiting && (
                <TimeFilter
                  value={url.range}
                  ranges={ADJUSTMENT_RANGES}
                  onChange={(range) =>
                    void setUrl({
                      range: range as (typeof ADJUSTMENT_RANGES)[number],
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
        {url.range === 'custom' && !waiting && (
          <OwnDates
            from={url.from}
            to={url.to}
            problem={problem}
            onChange={(change) => void setUrl({ ...change, page: null })}
          />
        )}
        {problem === null && results()}
      </LineTabs>
      <AdjustmentPanel
        id={url.id}
        abilities={abilities}
        onClose={() => void setUrl({ id: null })}
      />
      {abilities.canAdjust && (
        <AdjustPanel
          id={url.adjust}
          store={store}
          abilities={abilities}
          onPick={(id) => void setUrl({ adjust: id })}
          // It stands on top of this list.
          onWaiting={() => undefined}
          onClose={() => void setUrl({ adjust: null })}
        />
      )}
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the adjustments' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) return empty();
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <AdjustmentsTable
            adjustments={adjustments}
            loading={list.isPending}
            canApprove={abilities.canApproveAdjustments}
            onOpen={(one) => void setUrl({ id: one.number }, { history: 'push' })}
          />
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'adjustment')}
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
          title='No adjustments match'
          text='Try another product or number, or a longer time.'
        >
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    return waiting ? (
      <EmptyPanel
        title='Nothing waits for approval'
        text='Large adjustments show here until somebody else approves them.'
      />
    ) : (
      <EmptyPanel
        title='No adjustments in this time'
        text='Damaged, expired, missing or found pieces show here once somebody adjusts the stock.'
      />
    );
  }
}
