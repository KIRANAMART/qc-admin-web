'use client';

import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { useState } from 'react';
import { useVendorApplication } from '../api/use-vendor-application';
import { ApplicationNotFound } from './application-not-found';
import { BackToApplications } from './back-to-applications';
import { ReviewPage } from './review-page';
import { ReviewSkeleton } from './review-skeleton';

/** VND-W1.2 review page: loads the application, then shows it. */
export function ApplicationReview({ id }: { id: string }) {
  const query = useVendorApplication(id);
  const [reloads, setReloads] = useState(0);

  const reload = async () => {
    const { isSuccess } = await query.refetch();
    // A new page: no old selection, banner or dialog.
    if (isSuccess) setReloads((count) => count + 1);
  };

  if (query.data) {
    return (
      <ReviewPage
        key={reloads}
        application={query.data}
        reloading={query.isFetching}
        onReload={() => void reload()}
      />
    );
  }
  if (query.error instanceof ApiError && query.error.status === 404) return <ApplicationNotFound />;
  return (
    <PageContainer pageTitle='Application'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError
            what='this application'
            error={query.error}
            onRetry={() => void query.refetch()}
          />
          <BackToApplications />
        </div>
      ) : (
        <ReviewSkeleton />
      )}
    </PageContainer>
  );
}
