'use client';

import Link from 'next/link';
import { buttonVariants, Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { IMPORT_PATH } from '@/features/products/lib/paths';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { useImport } from '../api/use-import';
import type { ImportAbilities } from '../types';
import { ImportView } from './import-view';

/** CAT-W3.5 to W3.7: loads one import, by number or id. */
export function ImportPage({ id, abilities }: { id: string; abilities: ImportAbilities }) {
  const query = useImport(id);
  if (query.data) {
    const { file_name: fileName, number } = query.data;
    return (
      <PageContainer pageTitle={`Import ${number}`} pageDescription={fileName}>
        <ImportView job={query.data} abilities={abilities} />
      </PageContainer>
    );
  }
  const back = (
    <Link href={IMPORT_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
      Back to all files
    </Link>
  );
  if (query.error instanceof ApiError && query.error.status === 404) {
    return (
      <PageContainer
        pageTitle='Import not found'
        pageDescription='The link is wrong, or the import is older than 90 days.'
      >
        <div>{back}</div>
      </PageContainer>
    );
  }
  return (
    <PageContainer pageTitle='Import'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this import' error={query.error} onRetry={() => void query.refetch()} />
          {back}
        </div>
      ) : (
        <div role='status' aria-label='Loading import' className='flex max-w-5xl flex-col gap-4'>
          <Skeleton className='h-10' />
          <Skeleton className='h-24' />
          <Skeleton className='h-64' />
        </div>
      )}
    </PageContainer>
  );
}
