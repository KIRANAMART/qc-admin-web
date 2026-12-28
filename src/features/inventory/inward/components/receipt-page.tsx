'use client';

import { useCallback, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import type { BuyingAbilities, GoodsReceiptDetail } from '../../types';
import { useReceipt } from '../api/use-receipt';
import { CountingDelivery } from './counting-delivery';
import { ReceiptProblem } from './receipt-problem';
import { ReceiptResult } from './receipt-result';

interface Props {
  /** Number (GR-000037) or id. */
  id: string;
  userId: string;
  abilities: BuyingAbilities;
}

/** One delivery: counting while it is open, then what came. */
export function ReceiptPage(props: Props) {
  const { data, isError, error, refetch } = useReceipt(props.id);
  const reload = useCallback(() => void refetch(), [refetch]);
  if (isError && !data) return <ReceiptProblem error={error} onRetry={reload} />;
  if (!data) {
    return (
      <PageContainer pageTitle='Goods inward'>
        <FormSkeleton label='Loading delivery' className='sm:grid-cols-3' />
      </PageContainer>
    );
  }
  return <Loaded key={data.receipt.id} {...props} detail={data} onReload={reload} />;
}

function Loaded({
  id,
  userId,
  abilities,
  detail,
  onReload
}: Props & { detail: GoodsReceiptDetail; onReload: () => void }) {
  const { status } = detail.receipt;
  const [atFirst] = useState(status);
  return status === 'counting' && abilities.canReceive ? (
    <CountingDelivery
      detail={detail}
      receiptKey={id}
      userId={userId}
      abilities={abilities}
      onClosed={onReload}
    />
  ) : (
    <ReceiptResult
      detail={detail}
      abilities={abilities}
      endedMeanwhile={atFirst === 'counting' && status !== 'counting'}
    />
  );
}
