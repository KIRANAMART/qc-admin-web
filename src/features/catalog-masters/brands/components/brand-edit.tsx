'use client';

import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { FormSkeleton } from '../../shared/components/form-skeleton';
import { useBrand } from '../api/use-brand';
import { BRANDS_PATH } from '../lib/paths';
import { BrandForm } from './brand-form';

/** Loads the brand, then shows the shared form in edit mode. */
export function BrandEdit({ id, canViewHistory }: { id: string; canViewHistory: boolean }) {
  const query = useBrand(id);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const back = (
    <Link href={BRANDS_PATH} className={buttonVariants({ variant: 'outline' })}>
      Back to brands
    </Link>
  );

  if (query.isError && query.error instanceof ApiError && query.error.status === 404) {
    return (
      <PageContainer
        pageTitle='Brand not found'
        pageDescription='This link may be wrong, or someone deleted the brand.'
      >
        <div>{back}</div>
      </PageContainer>
    );
  }
  if (query.data) {
    return (
      <PageContainer
        pageTitle={`Edit ${query.data.name}`}
        pageDescription='Changes count in every city.'
      >
        <BrandForm
          key={reloads}
          brand={query.data}
          canEdit
          canViewHistory={canViewHistory}
          onReload={async () => {
            if ((await query.refetch()).isSuccess) setReloads((n) => n + 1);
          }}
        />
      </PageContainer>
    );
  }
  return (
    <PageContainer pageTitle='Edit brand' pageDescription='Name, price rule, logo and status.'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this brand' error={query.error} onRetry={() => void query.refetch()} />
          {back}
        </div>
      ) : (
        <FormSkeleton label='Loading brand' className='max-w-5xl md:grid-cols-2' />
      )}
    </PageContainer>
  );
}
