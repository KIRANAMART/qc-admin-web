'use client';

import type { MouseEvent, ReactNode } from 'react';
import { Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useStore } from '../api/use-store';
import type { StoreAbilities, StoreStatus, StoreTab } from '../types';
import { StoreStatusBadge, StoreTypeBadge } from './store-badges';
import { isNotFound, StoreNotFound } from './store-not-found';
import { StoreTabs } from './store-tabs';

/** Frame of the Service area and Timings tabs: store name, tabs, and the load states. */
export function StoreTabPage({
  id,
  tabs,
  current,
  abilities,
  store,
  what,
  query,
  skeleton,
  onLeave,
  children
}: {
  id: string;
  tabs: StoreTab[];
  current: string;
  abilities: StoreAbilities;
  /** From the answer of the tab itself; undefined until it is there. */
  store: { code: string; name: string; status: StoreStatus } | undefined;
  /** "the service area", for the error text. */
  what: string;
  query: { isError: boolean; error: unknown; refetch: () => unknown };
  skeleton: ReactNode;
  onLeave?: (event: MouseEvent) => void;
  children: ReactNode;
}) {
  // Only for the type and the city, so the page doesn't wait for it.
  const details = useStore(id, abilities.canViewStore).data;

  // Data first: a failed refresh in the background must not replace the page.
  if (!store && query.isError && isNotFound(query.error)) return <StoreNotFound />;
  const city = details ? ` · ${details.city.name}` : '';
  return (
    <PageContainer
      pageTitle={store?.name ?? 'Store'}
      pageDescription={store && `${store.code}${city}`}
    >
      <div className='flex flex-col gap-4'>
        {store && (
          <div className='flex flex-wrap gap-2'>
            <StoreStatusBadge status={store.status} />
            {details && <StoreTypeBadge type={details.type} />}
          </div>
        )}
        <StoreTabs storeId={id} tabs={tabs} current={current} onLeave={onLeave} />
        {store ? (
          children
        ) : query.isError ? (
          <LoadError what={what} error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          skeleton
        )}
      </div>
    </PageContainer>
  );
}

/** Grey lines for one card. */
export function CardSkeleton({ lines }: { lines: number }) {
  return (
    <div className='flex flex-col gap-5 rounded-xl border p-4'>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className='h-6' />
      ))}
    </div>
  );
}
