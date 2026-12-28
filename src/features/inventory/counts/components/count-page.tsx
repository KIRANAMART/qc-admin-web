'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { formatWhen } from '@/features/audit-log/lib/format';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { countsHref } from '../../shared/lib/paths';
import type { InventoryAbilities, StockCount } from '../../types';
import { useCount } from '../api/use-count';
import { CountStatusBadge } from './count-status-badge';
import { CountingView } from './counting-view';
import { CountLink } from './result-banner';
import { ReviewView } from './review-view';

/** One stock count: counting, then the review, then the result, all at the same address. */
export function CountPage({
  number,
  userId,
  abilities
}: {
  /** SC-000015, or the id. */
  number: string;
  /** Whose numbers wait on this device. */
  userId: string;
  abilities: InventoryAbilities;
}) {
  const query = useCount(number);
  const { data: count, refetch } = query;
  const reload = useCallback(() => void refetch(), [refetch]);
  if (!count) {
    if (!query.isError) return <PageContainer isLoading>{null}</PageContainer>;
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return (
      <PageContainer pageTitle='Stock count'>
        {missing ? (
          <EmptyPanel
            title='Count not found'
            text='The link is wrong, or the store is not in your cities.'
          >
            <Link href={countsHref()} className={buttonVariants({ variant: 'outline' })}>
              Back to stock counts
            </Link>
          </EmptyPanel>
        ) : (
          <LoadError what='this count' error={query.error} onRetry={reload} />
        )}
      </PageContainer>
    );
  }
  return (
    <PageContainer
      pageTitle={`${WHAT[count.status]}: ${count.title}`}
      pageDescription={about(count)}
      pageHeaderAction={<CountStatusBadge status={count.status} />}
    >
      <div className='flex flex-1 flex-col gap-4'>
        <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-sm'>
          <Link
            href={countsHref({ store: count.store.code })}
            className='inline-flex items-center gap-1 underline-offset-4 hover:underline'
          >
            <Icons.chevronLeft className='size-4' aria-hidden='true' />
            Stock counts
          </Link>
          {count.again_of && (
            <span className='text-muted-foreground'>
              Counts products of <CountLink number={count.again_of.number} /> again
            </span>
          )}
        </div>
        {count.status === 'counting' ? (
          <CountingView
            key={count.id}
            count={count}
            userId={userId}
            abilities={abilities}
            onChanged={reload}
          />
        ) : (
          <ReviewView key={count.id} count={count} abilities={abilities} onReload={reload} />
        )}
      </div>
    </PageContainer>
  );
}

const WHAT: Record<StockCount['status'], string> = {
  counting: 'Count',
  to_review: 'Review',
  finished: 'Count',
  rejected: 'Count',
  cancelled: 'Count'
};

function about({
  number,
  store,
  created_by_name: by,
  created_at: from,
  submitted_at: to
}: StockCount) {
  const when = to ? `${formatWhen(from)} to ${formatWhen(to)}` : formatWhen(from);
  return `${number}. ${storeName(store)}. Started by ${by}, ${when}.`;
}
