'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import { buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { receiptHref } from '../../shared/lib/paths';
import type { BuyingAbilities } from '../../types';
import { useReceipt } from '../api/use-receipt';
import { FinishView } from './finish-view';
import { ReceiptProblem } from './receipt-problem';

/** Everything on one page before the stock changes. */
export function FinishPage({ id, abilities }: { id: string; abilities: BuyingAbilities }) {
  const { data, isError, error, refetch } = useReceipt(id);
  const reload = useCallback(() => void refetch(), [refetch]);
  if (isError && !data) return <ReceiptProblem error={error} onRetry={reload} />;
  if (!data) {
    return (
      <PageContainer pageTitle='Check and finish'>
        <FormSkeleton label='Loading delivery' className='sm:grid-cols-2' />
      </PageContainer>
    );
  }
  const { number, status } = data.receipt;
  if (status !== 'counting') {
    return (
      <PageContainer pageTitle='Check and finish' pageDescription={number}>
        <EmptyPanel
          title={status === 'finished' ? 'This delivery is finished' : 'This delivery was stopped'}
          text={
            status === 'finished'
              ? 'The goods are in the stock. Corrections are made with an adjustment.'
              : 'Nothing went into the stock. You can receive the order again.'
          }
        >
          <Link href={receiptHref(number)} className={buttonVariants()}>
            Open the result
          </Link>
        </EmptyPanel>
      </PageContainer>
    );
  }
  return <FinishView detail={data} receiptKey={id} abilities={abilities} onReload={reload} />;
}
