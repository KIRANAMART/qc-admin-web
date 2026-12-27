'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { useFormMasters } from '@/features/products/hooks/use-form-masters';
import type { ProductAbilities } from '@/features/products/types';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { useProductRequest } from '../api/use-product-request';
import { ApproveClosed } from './approve-closed';
import { ApproveForm } from './approve-form';
import { BackToRequests, RequestNotFound } from './request-not-found';

const TITLE = 'Finish and approve';

/** CAT-W3.3: loads the request, the categories and the attributes, then shows the filled-in form. */
export function ApprovePage({
  id,
  abilities
}: {
  id: string;
  abilities: Pick<ProductAbilities, 'canCreateBrand' | 'canCreateTax'>;
}) {
  const query = useProductRequest(id);
  const { masters, error: mastersError, retry } = useFormMasters();
  // The decision of this page changes the request; the form must not disappear before we leave.
  const [started, setStarted] = useState(false);
  const request = query.data;

  if (query.error instanceof ApiError && query.error.status === 404) return <RequestNotFound />;
  if (request && !started && (request.status !== 'waiting' || request.match === 'same_barcode')) {
    return <ApproveClosed request={request} />;
  }
  if (request && masters) {
    return (
      <PageContainer
        pageTitle={TITLE}
        pageDescription={`${request.name} · ${request.number} · ${request.vendor.name}`}
      >
        <ApproveForm
          request={request}
          masters={masters}
          abilities={abilities}
          onStart={() => setStarted(true)}
        />
      </PageContainer>
    );
  }
  const error = query.error ?? mastersError;
  return (
    <PageContainer pageTitle={TITLE}>
      {error ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError
            what={query.error ? 'this request' : 'the form'}
            error={error}
            onRetry={() => {
              if (query.error) void query.refetch();
              retry();
            }}
          />
          <BackToRequests />
        </div>
      ) : (
        <FormSkeleton
          label='Loading product form'
          fields={8}
          className='max-w-6xl md:grid-cols-2'
        />
      )}
    </PageContainer>
  );
}
