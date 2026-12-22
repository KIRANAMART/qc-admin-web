'use client';

import Link from 'next/link';
import { buttonVariants, Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useStore } from '../api/use-store';
import { editStoreHref } from '../lib/paths';
import { OVERVIEW_TAB } from '../lib/tabs';
import type { Store, StoreAbilities, StoreTab } from '../types';
import { StoreStatusBadge, StoreTypeBadge } from './store-badges';
import { StoreClosedBanner } from './store-closed-banner';
import { StoreDetailsCard } from './store-details-card';
import { StoreHistoryCard } from './store-history-card';
import { StoreLocationCard } from './store-location-card';
import { BackToStores, isNotFound, StoreNotFound } from './store-not-found';
import { StoreSetupCard } from './store-setup-card';
import { StoreSwitchCard } from './store-switch-card';
import { StoreTabs } from './store-tabs';

/** STR-W2.3 store page, Overview tab. */
export function StoreDetail({
  id,
  abilities,
  tabs
}: {
  id: string;
  abilities: StoreAbilities;
  tabs: StoreTab[];
}) {
  const query = useStore(id);

  // Data first: a failed refresh in the background must not replace the page.
  if (query.data) return <Overview store={query.data} abilities={abilities} tabs={tabs} />;
  if (query.isError && isNotFound(query.error)) return <StoreNotFound />;
  return (
    <PageContainer pageTitle='Store'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this store' error={query.error} onRetry={() => void query.refetch()} />
          <BackToStores />
        </div>
      ) : (
        <DetailSkeleton />
      )}
    </PageContainer>
  );
}

function Overview({
  store,
  abilities,
  tabs
}: {
  store: Store;
  abilities: StoreAbilities;
  tabs: StoreTab[];
}) {
  const inSetup = store.status === 'setup';
  return (
    <PageContainer
      pageTitle={store.name}
      pageDescription={`${store.code} · ${store.city.name}`}
      pageHeaderAction={
        abilities.canEdit ? <EditLink store={store} className='max-md:hidden' /> : undefined
      }
    >
      <div className='flex flex-col gap-4'>
        <div className='flex flex-wrap gap-2'>
          <StoreStatusBadge status={store.status} />
          <StoreTypeBadge type={store.type} />
        </div>
        <StoreTabs storeId={store.id} tabs={tabs} current={OVERVIEW_TAB} />
        <StoreClosedBanner store={store} />
        <StoreSwitchCard store={store} abilities={abilities} />
        <div className='grid items-start gap-4 md:grid-cols-2'>
          {/* In setup, what is missing comes first. */}
          {inSetup && <StoreSetupCard store={store} abilities={abilities} tabs={tabs} />}
          <StoreDetailsCard store={store} />
          <StoreLocationCard store={store} />
          {!inSetup && <StoreSetupCard store={store} abilities={abilities} tabs={tabs} />}
          <StoreHistoryCard store={store} canViewAll={abilities.canViewHistory} />
        </div>
        {abilities.canEdit && <EditLink store={store} className='md:hidden' />}
      </div>
    </PageContainer>
  );
}

function EditLink({ store, className }: { store: Store; className: string }) {
  return (
    <Link
      href={editStoreHref(store.id)}
      className={cn(buttonVariants({ variant: 'outline' }), className)}
    >
      Edit
    </Link>
  );
}

function DetailSkeleton() {
  return (
    <div role='status' aria-label='Loading store' className='flex flex-col gap-4'>
      <Skeleton className='h-6 w-48' />
      <Skeleton className='h-20' />
      <div className='grid gap-4 md:grid-cols-2'>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className='h-40' />
        ))}
      </div>
    </div>
  );
}
