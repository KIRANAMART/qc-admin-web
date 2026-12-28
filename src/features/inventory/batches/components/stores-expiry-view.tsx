'use client';

import { useQueryState } from 'nuqs';
import { LoadError } from '@/features/staff-users/components/load-error';
import { StoreBar } from '../../shared/components/store-bar';
import type { Store } from '../../types';
import { useExpiryByStore } from '../api/use-expiry-by-store';
import { batchesUrlState } from '../lib/url-state';
import { DayChips } from './day-chips';
import { StoresExpiryTable } from './stores-expiry-table';

/** `?store=all`, for a city head. */
export function StoresExpiryView({
  stores,
  onStore
}: {
  stores: Store[];
  onStore: (code: string) => void;
}) {
  const [days, setDays] = useQueryState('days', batchesUrlState.days);
  const { data, isPending, isError, error, refetch } = useExpiryByStore({ days });
  return (
    <div className='flex flex-col gap-4'>
      <StoreBar stores={stores} store={null} all='All my stores' onPick={onStore} />
      <DayChips value={days} onChange={(next) => void setDays(next)} />
      {isError && !data ? (
        <LoadError what='the stores' error={error} onRetry={() => void refetch()} />
      ) : (
        <StoresExpiryTable stores={data ?? []} loading={isPending} days={days} onOpen={onStore} />
      )}
    </div>
  );
}
