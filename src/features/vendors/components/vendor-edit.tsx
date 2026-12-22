'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { StoreFormSkeleton } from '@/features/stores/components/store-form-skeleton';
import { isNotFound } from '@/features/stores/components/store-not-found';
import { useVendorForEdit } from '../api/use-vendor-for-edit';
import { VendorForm } from './vendor-form';
import { VendorLoadError } from './vendor-load-error';
import { VendorNotFound } from './vendor-not-found';

/** VND-W2.3: loads the vendor, then shows the form. There is no create: vendors are approved. */
export function VendorEdit({ id }: { id: string }) {
  const query = useVendorForEdit(id);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const reload = async () => {
    const { isSuccess } = await query.refetch();
    if (isSuccess) setReloads((n) => n + 1);
  };

  if (query.data) {
    return (
      <PageContainer
        pageTitle={`Edit ${query.data.business.shop_name}`}
        pageDescription={query.data.number}
      >
        <VendorForm key={reloads} vendor={query.data} onReload={() => void reload()} />
      </PageContainer>
    );
  }
  if (query.isError && isNotFound(query.error)) return <VendorNotFound />;
  return (
    <PageContainer pageTitle='Edit vendor'>
      {query.isError ? (
        <VendorLoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <StoreFormSkeleton label='Loading vendor' />
      )}
    </PageContainer>
  );
}
