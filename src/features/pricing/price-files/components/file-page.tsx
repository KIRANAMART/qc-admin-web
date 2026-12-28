'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { buttonVariants, Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { refreshPrices } from '../../price-list/api/refresh-prices';
import { PRICE_FILES_PATH } from '../../shared/lib/paths';
import type { PricingAbilities } from '../../types';
import { usePriceFile } from '../api/use-price-file';
import { FileView } from './file-view';

/** PRC-W1.2: loads one price file, by number or id. */
export function FilePage({ id, abilities }: { id: string; abilities: PricingAbilities }) {
  const query = usePriceFile(id);
  useRefreshAfterSaving(query.data?.status === 'running');
  if (query.data) {
    return (
      <PageContainer
        pageTitle={`Price file ${query.data.number}`}
        pageDescription={query.data.file_name}
      >
        <FileView file={query.data} abilities={abilities} />
      </PageContainer>
    );
  }
  const back = (
    <Link href={PRICE_FILES_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
      Back to price files
    </Link>
  );
  if (query.error instanceof ApiError && query.error.status === 404) {
    return (
      <PageContainer
        pageTitle='Price file not found'
        pageDescription='The link is wrong, or the file is older than 90 days.'
      >
        <div>{back}</div>
      </PageContainer>
    );
  }
  return (
    <PageContainer pageTitle='Price file'>
      {query.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='this file' error={query.error} onRetry={() => void query.refetch()} />
          {back}
        </div>
      ) : (
        <div
          role='status'
          aria-label='Loading price file'
          className='flex max-w-5xl flex-col gap-4'
        >
          <Skeleton className='h-10' />
          <Skeleton className='h-24' />
          <Skeleton className='h-64' />
        </div>
      )}
    </PageContainer>
  );
}

/** The price list and the history are old once a file was saved. */
function useRefreshAfterSaving(running: boolean) {
  const queryClient = useQueryClient();
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !running) void refreshPrices(queryClient);
    was.current = running;
  }, [running, queryClient]);
}
