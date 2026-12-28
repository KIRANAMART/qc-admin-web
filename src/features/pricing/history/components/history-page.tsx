'use client';

import { useQueryStates } from 'nuqs';
import { useCallback } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { usePriceStores } from '../../shared/api/use-price-stores';
import { LineTabs } from '../../shared/components/line-tabs';
import { storeName } from '../../shared/lib/pack-size';
import type { PriceSource, PricingAbilities } from '../../types';
import { usePriceHistory } from '../api/use-price-history';
import { SOURCE_LABELS } from '../lib/change-text';
import { daysOf, historyUrlState, RANGE_LABELS, type HistoryRange } from '../lib/url-state';
import { ChangesTable } from './changes-table';
import { CursorButtons } from './cursor-buttons';
import { DateFilter, OwnDates } from './date-filter';
import { ProductHistoryPanel, type HistoryItem } from './product-history-panel';

const SOURCES = {
  stores: ['hand', 'rule', 'file', 'mrp'],
  vendors: ['vendor', 'mrp']
} as const satisfies Record<string, PriceSource[]>;

/** PRC-W1.4 every change of a selling price. Nobody can change or delete a line. */
export function HistoryPage({ abilities }: { abilities: PricingAbilities }) {
  const [url, setUrl] = useQueryStates(historyUrlState, { history: 'replace' });
  const stores = usePriceStores();
  const ofVendors = url.tab === 'vendors';
  const store = ofVendors ? undefined : stores.data?.find(({ code }) => code === url.store);
  const days = daysOf(url);
  const problem = 'problem' in days ? days.problem : null;
  // The filter needs the id of the store in the link.
  const waiting = !ofVendors && url.store !== null && stores.isPending;
  const history = usePriceHistory(
    {
      of: url.tab,
      search: url.q.trim() || undefined,
      storeId: store?.id,
      source: url.source ?? undefined,
      ...('problem' in days ? {} : days),
      cursor: url.cursor ?? undefined
    },
    problem === null && !waiting
  );
  const changes = history.data?.data ?? [];
  const active = [store, url.source].filter(Boolean).length;

  const onSearch = useCallback(
    (q: string) => void setUrl({ q: q || null, cursor: null }),
    [setUrl]
  );
  const clear = () => void setUrl({ q: null, store: null, source: null, cursor: null });
  const setRange = (range: HistoryRange) =>
    void setUrl({
      range,
      cursor: null,
      from: range === 'custom' ? todayInIst() : null,
      to: range === 'custom' ? todayInIst() : null
    });

  const itemStore = stores.data?.find(({ code }) => code === url.at);
  const item: HistoryItem | null = url.listing
    ? { kind: 'vendor', listingId: url.listing }
    : url.item && itemStore
      ? { kind: 'store', packSizeId: url.item, store: itemStore }
      : null;

  return (
    <PageContainer
      pageTitle='Price history'
      pageDescription='Every change of a selling price: who, when, and what it was before.'
    >
      <LineTabs
        label='Price history'
        tabs={[
          { value: 'stores', label: 'Our stores' },
          { value: 'vendors', label: 'Vendors' }
        ]}
        value={url.tab}
        onChange={(tab) =>
          void setUrl({
            tab,
            store: null,
            source: null,
            cursor: null,
            item: null,
            at: null,
            listing: null
          })
        }
      >
        <ListFilters
          what='price changes'
          placeholder='Search name, SKU or barcode'
          search={url.q}
          active={active}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) => (
            <>
              <DateFilter range={url.range} onChange={setRange} className={className} />
              {!ofVendors && (
                <FilterSelect
                  label='Store'
                  value={store?.code ?? null}
                  options={(stores.data ?? []).map((one) => ({
                    value: one.code,
                    label: storeName(one)
                  }))}
                  onChange={(code) => void setUrl({ store: code, cursor: null })}
                  className={className}
                />
              )}
              <FilterSelect
                label='Changed by'
                value={url.source}
                options={SOURCES[url.tab].map((value) => ({ value, label: SOURCE_LABELS[value] }))}
                onChange={(source) => void setUrl({ source, cursor: null })}
                className={className}
              />
            </>
          )}
        </ListFilters>
        {url.range === 'custom' && (
          <OwnDates
            from={url.from}
            to={url.to}
            problem={problem}
            onChange={(change) => void setUrl({ ...change, cursor: null })}
          />
        )}
        {problem === null && results()}
      </LineTabs>
      <ProductHistoryPanel
        item={item}
        abilities={abilities}
        onClose={() => void setUrl({ item: null, at: null, listing: null })}
      />
    </PageContainer>
  );

  function results() {
    if (history.isError && !history.data) {
      return (
        <LoadError
          what='the price history'
          error={history.error}
          onRetry={() => void history.refetch()}
        />
      );
    }
    if (history.data && !history.isPlaceholderData && changes.length === 0) {
      if (url.q !== '' || active > 0) {
        return (
          <EmptyPanel title='No changes match' text='Try another name or clear the filters.'>
            <Button variant='outline' onClick={clear}>
              Clear filters
            </Button>
          </EmptyPanel>
        );
      }
      const short = url.range === 'today' || url.range === '7d';
      return (
        <EmptyPanel
          title={
            url.range === 'custom'
              ? 'No price changes on these days'
              : `No price changes ${url.range === 'today' ? 'today' : `in the ${RANGE_LABELS[url.range].toLowerCase()}`}`
          }
          text='Pick a longer time to see older changes.'
        >
          {short && (
            <Button variant='outline' onClick={() => setRange('30d')}>
              Show last 30 days
            </Button>
          )}
        </EmptyPanel>
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', history.isPlaceholderData && 'opacity-60')}>
          <ChangesTable
            changes={changes}
            loading={!history.data}
            ofVendors={ofVendors}
            onOpen={(change) =>
              void setUrl(
                change.listing_id
                  ? { listing: change.listing_id }
                  : { item: change.pack_size_id, at: change.store?.code ?? null },
                { history: 'push' }
              )
            }
          />
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p className='text-muted-foreground text-sm' aria-live='polite'>
            {history.data
              ? `${countOf(changes.length, 'change')} on this page, newest first`
              : 'Loading…'}
          </p>
          <CursorButtons
            meta={history.data?.meta}
            onMove={(cursor) => void setUrl({ cursor }, { history: 'push' })}
          />
        </div>
      </>
    );
  }
}
