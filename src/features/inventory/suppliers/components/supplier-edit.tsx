'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { useCityOptions } from '@/features/stores/api/use-city-options';
import type { BuyingAbilities } from '../../types';
import { useSupplierForEdit } from '../api/use-supplier-for-edit';
import { SupplierForm } from './supplier-form';
import { SupplierProblem } from './supplier-problem';

export function SupplierEdit({ id, abilities }: { id: string; abilities: BuyingAbilities }) {
  const query = useSupplierForEdit(id);
  const cities = useCityOptions(true);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const reload = async () => {
    const { isSuccess } = await query.refetch();
    if (isSuccess) setReloads((n) => n + 1);
  };

  const supplier = query.data?.supplier;
  const error = (supplier ? null : query.error) ?? (cities.data ? null : cities.error);
  if (error) {
    return (
      <SupplierProblem
        error={error}
        onRetry={() => void Promise.all([query.refetch(), cities.refetch()])}
      />
    );
  }
  if (!supplier || !cities.data) {
    return (
      <PageContainer pageTitle='Edit supplier'>
        <FormSkeleton label='Loading supplier' className='max-w-4xl sm:grid-cols-2' />
      </PageContainer>
    );
  }
  return (
    <PageContainer pageTitle={`Edit ${supplier.name}`} pageDescription={supplier.number}>
      <SupplierForm
        key={reloads}
        supplier={supplier}
        cities={cities.data}
        abilities={abilities}
        onReload={() => void reload()}
      />
    </PageContainer>
  );
}
