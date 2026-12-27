'use client';

import { useState } from 'react';
import { Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { useProductRequest } from '../api/use-product-request';
import type { RequestAbilities } from '../types';
import { BackToRequests, RequestNotFound } from './request-not-found';
import { ReviewPage } from './review-page';

/** CAT-W3.2 review page: loads the request, then shows it. */
export function RequestReview({ id, abilities }: { id: string; abilities: RequestAbilities }) {
  const query = useProductRequest(id);
  const [reloads, setReloads] = useState(0);

  if (query.data) {
    return (
      <ReviewPage
        // A new page after a reload: no old selection, banner or dialog.
        key={reloads}
        request={query.data}
        abilities={abilities}
        reloading={query.isFetching}
        onReload={async () => {
          if ((await query.refetch()).isSuccess) setReloads((count) => count + 1);
        }}
      />
    );
  }
  if (query.error instanceof ApiError && query.error.status === 404) return <RequestNotFound />;
  return (
    <PageContainer pageTitle='Product request'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this request' error={query.error} onRetry={() => void query.refetch()} />
          <BackToRequests />
        </div>
      ) : (
        <div role='status' aria-label='Loading request' className='flex flex-col gap-4'>
          <Skeleton className='h-28' />
          <Skeleton className='h-96' />
          <Skeleton className='h-40' />
        </div>
      )}
    </PageContainer>
  );
}
