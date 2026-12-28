'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { formatPaise } from '@/features/products/lib/money';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { AdjustPanel } from '../../adjustments/components/adjust-panel';
import { StoreBar } from '../../shared/components/store-bar';
import { Tiles } from '../../shared/components/tiles';
import { inwardHref } from '../../shared/lib/paths';
import type { BatchTab, BuyingAbilities, StockBatch, Store } from '../../types';
import { useBatchList } from '../api/use-batch-list';
import { totalsOf } from '../lib/batch-text';
import { BATCH_TABS, batchesUrlState, NO_PANEL } from '../lib/url-state';
import { BatchesTable } from './batches-table';
import { CorrectBatchPanel } from './correct-batch-panel';
import { DayChips } from './day-chips';
import { NoDateList } from './no-date-list';
import { PickingPanel } from './picking-panel';

const TAB_LABELS: Record<BatchTab, string> = {
  soon: 'Ends soon',
  take_off: 'Take off',
  no_date: 'No date',
  all: 'All batches'
};

export function BatchesView({
  store,
  stores,
  abilities,
  onStore
}: {
  store: Store;
  stores: Store[];
  abilities: BuyingAbilities;
  onStore: (code: string) => void;
}) {
  const [url, setUrl] = useQueryStates(batchesUrlState, { history: 'replace' });
  // The open panel keeps its batch, also when the list is loaded again without it.
  const [picked, setPicked] = useState<StockBatch | null>(null);
  const list = useBatchList({
    storeId: store.id,
    tab: url.status,
    days: url.days,
    search: url.q,
    page: url.page,
    perPage: url.size
  });
  const batches = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const totals = totalsOf(list.data?.meta);
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '';
  const batchOf = (id: string | null) =>
    id === null
      ? null
      : (batches.find((one) => one.id === id) ?? (picked?.id === id ? picked : null));
  const toTakeOff = abilities.canTakeOff ? batchOf(url.adjust) : null;

  const pastTheEnd = loaded && batches.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, page: null });
  const close = () => void setUrl(NO_PANEL);

  return (
    <div className='flex flex-col gap-4'>
      <StoreBar
        stores={stores}
        store={store}
        all='All my stores'
        onPick={(code) => {
          void setUrl({ page: null, ...NO_PANEL });
          onStore(code);
        }}
      />
      <LineTabs
        label='Batches'
        tabs={BATCH_TABS.map((value) => ({
          value,
          label: TAB_LABELS[value],
          count: totals?.[value].batches
        }))}
        value={url.status}
        onChange={(status) => void setUrl({ status, page: null })}
      >
        {url.status === 'soon' && (
          <>
            {totals && (
              <Tiles
                label='Expiry in numbers'
                tiles={[
                  {
                    label: `Ends within ${url.days} days`,
                    value: formatPaise(totals.soon.value_paise),
                    hint: 'At buying cost'
                  },
                  {
                    label: 'Pieces to take off',
                    value: totals.take_off.pieces.toLocaleString('en-IN'),
                    hint:
                      totals.take_off.pieces === 0
                        ? 'Nothing to do'
                        : `${formatPaise(totals.take_off.value_paise)}, not sold any more`,
                    alarm: totals.take_off.pieces > 0
                  }
                ]}
              />
            )}
            <DayChips value={url.days} onChange={(days) => void setUrl({ days, page: null })} />
          </>
        )}
        <div className='print:hidden'>
          <ListFilters
            what='batches'
            placeholder='Search name, SKU, barcode or batch'
            search={url.q}
            active={0}
            onSearch={onSearch}
            onClear={clear}
          />
        </div>
        {results()}
      </LineTabs>
      <AdjustPanel
        id={toTakeOff?.stock_item.id ?? null}
        store={store}
        abilities={abilities}
        start={
          toTakeOff
            ? { reason: 'expired', batch: toTakeOff.id, pieces: String(toTakeOff.pieces) }
            : undefined
        }
        onPick={() => undefined}
        onWaiting={() => undefined}
        onClose={close}
      />
      <CorrectBatchPanel
        batch={abilities.canCorrectBatches ? batchOf(url.batch) : null}
        onClose={close}
      />
      <PickingPanel id={url.product} onClose={close} />
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the batches' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) return empty();
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          {url.status === 'no_date' ? (
            <NoDateList
              batches={batches}
              loading={list.isPending}
              canEdit={abilities.canCorrectBatches}
            />
          ) : (
            <BatchesTable
              batches={batches}
              loading={list.isPending}
              soonDays={url.days}
              abilities={abilities}
              actions={{
                onTakeOff: (batch) => open(batch, { adjust: batch.id }),
                onCorrect: (batch) => open(batch, { batch: batch.id }),
                onPicking: (batch) => open(batch, { product: batch.stock_item.id })
              }}
            />
          )}
        </div>
        <div className='print:hidden'>
          <ListFooter
            summary={list.isPending ? 'Loading…' : countOf(total, 'batch', 'batches')}
            total={total}
            page={url.page}
            size={url.size}
            onChange={(next) => void setUrl(next)}
          />
        </div>
      </>
    );
  }

  function open(batch: StockBatch, panel: Partial<Record<keyof typeof NO_PANEL, string>>) {
    setPicked(batch);
    void setUrl({ ...NO_PANEL, ...panel }, { history: 'push' });
  }

  function empty() {
    if (filtered) {
      return (
        <EmptyPanel
          title='No batches match'
          text='Try another name, barcode or batch, or more days.'
        >
          <Button variant='outline' onClick={clear}>
            Clear search
          </Button>
        </EmptyPanel>
      );
    }
    if (totals && totals.all.batches === 0) {
      return (
        <EmptyPanel
          title='No batches yet'
          text='Batches come with goods inward. Each delivery brings its batch numbers and dates.'
        >
          {abilities.canViewReceipts && (
            <Link href={inwardHref({ store: store.code })} className={buttonVariants()}>
              Receive goods
            </Link>
          )}
        </EmptyPanel>
      );
    }
    switch (url.status) {
      case 'soon':
        return (
          <EmptyPanel
            title='Nothing ends soon'
            text={`No batch has its last day to sell within ${url.days} days.`}
          />
        );
      case 'take_off':
        return <EmptyPanel title='Nothing to take off' text='Every batch can still be sold.' />;
      default:
        return (
          <EmptyPanel title='Every batch has a date' text='New ones without a date show here.' />
        );
    }
  }
}
