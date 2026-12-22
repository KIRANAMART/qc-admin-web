'use client';

import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { NEW_CITY_PATH } from '@/features/cities/lib/paths';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCityOptions } from '../api/use-city-options';
import { StoreForm } from './store-form';
import { StoreFormSkeleton } from './store-form-skeleton';
import { BackToStores } from './store-not-found';

/** Loads the cities in scope, then shows the shared form in create mode. */
export function StoreCreate({
  allCities,
  canAddCity
}: {
  /** A city head keeps their own city; it can't be changed. */
  allCities: boolean;
  canAddCity: boolean;
}) {
  const cities = useCityOptions(true);

  const body = () => {
    if (cities.data && cities.data.length > 0) {
      return <StoreForm cities={cities.data} cityLocked={!allCities} />;
    }
    if (cities.data) {
      return (
        <EmptyPanel title='No cities yet' text='A store belongs to a city, so add the city first.'>
          {canAddCity && (
            <Link href={NEW_CITY_PATH} className={buttonVariants()}>
              Add a city
            </Link>
          )}
        </EmptyPanel>
      );
    }
    if (cities.isError) {
      return (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='the cities' error={cities.error} onRetry={() => void cities.refetch()} />
          <BackToStores />
        </div>
      );
    }
    return <StoreFormSkeleton label='Loading cities' />;
  };

  return (
    <PageContainer
      pageTitle='Add store'
      pageDescription='A new store starts in Setup. It can open once it has a service area and timings.'
    >
      {body()}
    </PageContainer>
  );
}
