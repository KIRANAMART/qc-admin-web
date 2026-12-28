'use client';

import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCityOptions } from '@/features/stores/api/use-city-options';
import type { BuyingAbilities } from '../../types';
import { SupplierForm } from './supplier-form';

export function SupplierCreate({ abilities }: { abilities: BuyingAbilities }) {
  const cities = useCityOptions(true);
  return (
    <PageContainer
      pageTitle='New supplier'
      pageDescription='One supplier serves all our stores in its cities.'
    >
      {cities.isError ? (
        <LoadError what='the cities' error={cities.error} onRetry={() => void cities.refetch()} />
      ) : cities.data ? (
        <SupplierForm cities={cities.data} abilities={abilities} />
      ) : (
        <FormSkeleton label='Loading form' className='max-w-4xl sm:grid-cols-2' />
      )}
    </PageContainer>
  );
}
