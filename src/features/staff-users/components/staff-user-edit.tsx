'use client';

import { Skeleton } from '@kiranamart/ui-web';
import { useStaffUser } from '../api/use-staff-user';
import type { Viewer } from '../types';
import { LoadError } from './load-error';
import { StaffUserForm } from './staff-user-form';

/** Loads the user, then shows the shared form in edit mode. */
export function StaffUserEdit({ id, viewer }: { id: string; viewer: Viewer }) {
  const query = useStaffUser(id);
  if (query.isPending) {
    return (
      <div role='status' aria-label='Loading staff user' className='flex max-w-2xl flex-col gap-4'>
        <Skeleton className='h-10' />
        <Skeleton className='h-10' />
        <Skeleton className='h-10' />
      </div>
    );
  }
  if (query.isError) {
    return (
      <LoadError what='this staff user' error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  return <StaffUserForm viewer={viewer} user={query.data} />;
}
