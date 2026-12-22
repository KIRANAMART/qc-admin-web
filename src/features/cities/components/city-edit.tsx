'use client';

import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants, Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { useCity } from '../api/use-city';
import { CITIES_PATH } from '../lib/paths';
import { CityForm } from './city-form';

/** Loads the city, then shows the shared form in edit mode. */
export function CityEdit({ id }: { id: string }) {
  const query = useCity(id);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const reload = async () => {
    const { isSuccess } = await query.refetch();
    if (isSuccess) setReloads((n) => n + 1);
  };

  if (query.data) {
    return (
      <PageContainer pageTitle={`Edit ${query.data.name}`} pageDescription={query.data.state}>
        <CityForm key={reloads} city={query.data} onReload={() => void reload()} />
      </PageContainer>
    );
  }
  if (query.isError && query.error instanceof ApiError && query.error.status === 404) {
    // Same text for "doesn't exist" and "outside your cities", so nothing leaks.
    return (
      <PageContainer
        pageTitle='City not found'
        pageDescription='This link may be wrong, or the city is outside your access.'
      >
        <div>
          <BackToCities />
        </div>
      </PageContainer>
    );
  }
  return (
    <PageContainer
      pageTitle='Edit city'
      pageDescription='Name, status, launch date and map centre.'
    >
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this city' error={query.error} onRetry={() => void query.refetch()} />
          <BackToCities />
        </div>
      ) : (
        <div
          role='status'
          aria-label='Loading city'
          className='grid max-w-3xl gap-x-4 gap-y-6 md:grid-cols-3'
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className='flex flex-col gap-2'>
              <Skeleton className='h-3 w-24' />
              <Skeleton className='h-9' />
            </div>
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function BackToCities() {
  return (
    <Link href={CITIES_PATH} className={buttonVariants({ variant: 'outline' })}>
      Back to cities
    </Link>
  );
}
