'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCityOptions } from '../api/use-city-options';
import { useStoreForEdit } from '../api/use-store-for-edit';
import { StoreForm } from './store-form';
import { StoreFormSkeleton } from './store-form-skeleton';
import { BackToStores, isNotFound, StoreNotFound } from './store-not-found';

/** Loads the store, then shows the shared form in edit mode. */
export function StoreEdit({ id, canListCities }: { id: string; canListCities: boolean }) {
  const query = useStoreForEdit(id);
  // Only for the city centre (map and 50 km rule). Without it the backend checks alone.
  const cities = useCityOptions(canListCities);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const reload = async () => {
    const { isSuccess } = await query.refetch();
    if (isSuccess) setReloads((n) => n + 1);
  };

  if (query.data) {
    return (
      <PageContainer pageTitle={`Edit ${query.data.name}`} pageDescription={query.data.code}>
        <StoreForm
          key={reloads}
          store={query.data}
          cities={cities.data ?? []}
          onReload={() => void reload()}
        />
      </PageContainer>
    );
  }
  if (query.isError && isNotFound(query.error)) return <StoreNotFound />;
  return (
    <PageContainer pageTitle='Edit store' pageDescription='Name, address, map pin and contact.'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this store' error={query.error} onRetry={() => void query.refetch()} />
          <BackToStores />
        </div>
      ) : (
        <StoreFormSkeleton label='Loading store' />
      )}
    </PageContainer>
  );
}
