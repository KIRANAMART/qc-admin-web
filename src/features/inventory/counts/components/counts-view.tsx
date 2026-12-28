'use client';

import { useQueryStates } from 'nuqs';
import { useEffect } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { StoreBar } from '../../shared/components/store-bar';
import type { InventoryAbilities, Store } from '../../types';
import { useCountList } from '../api/use-count-list';
import { COUNT_STATUS_LABELS, COUNT_STATUSES } from '../lib/count-text';
import { countListUrlState } from '../lib/url-state';
import { CountsTable } from './counts-table';
import { StartCountPanel } from './start-count-panel';

/** The counts of one store: those that need somebody first, then the newest. */
export function CountsView({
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
  const [url, setUrl] = useQueryStates(countListUrlState, { history: 'replace' });
  const list = useCountList({
    storeId: store.id,
    status: url.status,
    page: url.page,
    perPage: url.size
  });
  const counts = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  const pastTheEnd = loaded && counts.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <StoreBar
          stores={stores}
          store={store}
          onPick={(code) => {
            void setUrl({ page: null });
            onStore(code);
          }}
        />
        <FilterSelect
          label='Status'
          value={url.status}
          options={COUNT_STATUSES.map((value) => ({ value, label: COUNT_STATUS_LABELS[value] }))}
          onChange={(status) => void setUrl({ status, page: null })}
        />
      </div>
      {results()}
      {abilities.canStartCounts && (
        <StartCountPanel
          open={url.start !== null}
          store={store}
          abilities={abilities}
          onClose={() => void setUrl({ start: null })}
        />
      )}
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return <LoadError what='the counts' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return url.status ? (
        <EmptyPanel title='No counts match' text='No count of this store has this status.'>
          <Button variant='outline' onClick={() => void setUrl({ status: null })}>
            Show all counts
          </Button>
        </EmptyPanel>
      ) : (
        <EmptyPanel
          title='No counts yet'
          text='Count one category a day, or the whole store at night. Differences are checked before the stock changes.'
        >
          {abilities.canStartCounts && (
            <Button onClick={() => void setUrl({ start: '1' })}>Start a count</Button>
          )}
        </EmptyPanel>
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <CountsTable counts={counts} loading={list.isPending} abilities={abilities} />
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'count')}
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  }
}
