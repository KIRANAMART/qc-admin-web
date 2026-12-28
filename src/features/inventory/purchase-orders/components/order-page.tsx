'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import type { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { useReceive } from '../../inward/hooks/use-receive';
import { editPurchaseOrderHref, PURCHASE_ORDERS_PATH } from '../../shared/lib/paths';
import type { BuyingAbilities, PurchaseOrder } from '../../types';
import { useOrder } from '../api/use-order';
import { useCopyDraft } from '../hooks/use-copy-draft';
import { orderActions } from '../lib/order-actions';
import { DownloadOrderButton } from './download-order-button';
import { MoneyBox } from './money-box';
import { OrderDialogs, type OrderQuestion } from './order-dialogs';
import { OrderFacts } from './order-facts';
import { OrderHistory } from './order-history';
import { OrderProblem } from './order-problem';
import { OrderRefused } from './order-refused';
import { PurchaseOrderBadge } from './order-status-badge';
import { OrderSteps } from './order-steps';
import { OrderedLines } from './ordered-lines';

/** One order: how far it is, what came, and the next step (INV-W2.2). */
export function OrderPage({ id, abilities }: { id: string; abilities: BuyingAbilities }) {
  const router = useRouter();
  const { data, isError, error, refetch } = useOrder(id);
  const { receive, starting } = useReceive();
  const { copyOrder, copying } = useCopyDraft();
  const [asked, setAsked] = useState<OrderQuestion | null>(null);
  const [refused, setRefused] = useState<ApiError | null>(null);

  if (isError && !data) return <OrderProblem error={error} onRetry={() => void refetch()} />;
  if (!data) {
    return (
      <PageContainer pageTitle='Purchase order'>
        <FormSkeleton label='Loading order' className='max-w-6xl sm:grid-cols-2' />
      </PageContainer>
    );
  }
  const { order } = data;
  const may = orderActions(order, abilities);
  const ask = (what: OrderQuestion['what']) => {
    setRefused(null);
    setAsked({ what, order });
  };

  return (
    <PageContainer
      pageTitle={order.number}
      pageDescription={order.supplier.name}
      pageHeaderAction={actions()}
    >
      <div className='flex flex-col gap-4'>
        {refused && <OrderRefused error={refused} canOpenReceipts={abilities.canViewReceipts} />}
        <Notices order={order} canEdit={may.edit} canDecide={may.sendBack} />
        <div className='flex flex-wrap items-center gap-3'>
          <OrderSteps status={order.status} />
          {(order.to_approve || order.status === 'cancelled') && (
            <PurchaseOrderBadge order={order} />
          )}
        </div>
        <OrderedLines lines={data.lines} sent={order.status !== 'draft'} />
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'>
          <OrderHistory history={data.history} />
          <div className='flex min-w-0 flex-col gap-4'>
            <OrderFacts detail={data} abilities={abilities} />
            <MoneyBox goods={order.goods_paise} gst={order.gst_paise} total={order.total_paise} />
          </div>
        </div>
      </div>
      <OrderDialogs
        key={asked?.what}
        asked={asked}
        onRefused={(problem) => {
          setRefused(problem);
          void refetch();
        }}
        onDeleted={() => router.push(PURCHASE_ORDERS_PATH)}
        onClose={() => setAsked(null)}
      />
    </PageContainer>
  );

  function actions() {
    return (
      <>
        {may.cancel && (
          <Button variant='outline' onClick={() => ask('cancel')}>
            Cancel order
          </Button>
        )}
        {may.close && (
          <Button variant='outline' onClick={() => ask('close')}>
            Close the order
          </Button>
        )}
        {may.remove && !may.sendBack && (
          <Button variant='outline' onClick={() => ask('delete')}>
            Delete draft
          </Button>
        )}
        {may.sendBack && (
          <Button variant='outline' onClick={() => ask('send_back')}>
            Send back…
          </Button>
        )}
        {(order.status === 'closed' || order.status === 'cancelled') && may.copy && (
          <Button variant='outline' loading={copying} onClick={() => void copyOrder(order)}>
            Copy
          </Button>
        )}
        <DownloadOrderButton order={order} />
        {may.edit && (
          <Link
            href={editPurchaseOrderHref(order.number)}
            className={cn(buttonVariants({ variant: may.approve ? 'outline' : 'default' }))}
          >
            Edit
          </Link>
        )}
        {may.approve && <Button onClick={() => ask('approve')}>Approve and send</Button>}
        {may.receive && (
          <Button loading={starting !== null} onClick={() => void receive(order.id)}>
            Receive goods
          </Button>
        )}
      </>
    );
  }
}

function Notices({
  order,
  canEdit,
  canDecide
}: {
  order: PurchaseOrder;
  canEdit: boolean;
  canDecide: boolean;
}) {
  if (order.to_approve && !canDecide) {
    return (
      <AuthBanner tone='info'>
        <p>
          <strong>Waits for approval</strong> by a city head or an admin
          {order.approval_asked_at && `, since ${formatWhen(order.approval_asked_at)}`}.{' '}
          {canEdit && (
            <Link
              href={editPurchaseOrderHref(order.number)}
              className='font-medium underline underline-offset-4'
            >
              Change it
            </Link>
          )}
        </p>
      </AuthBanner>
    );
  }
  if (order.sent_back_reason && order.status === 'draft') {
    return (
      <AuthBanner tone='warning'>
        <p>
          <strong>Sent back:</strong> {order.sent_back_reason}
        </p>
      </AuthBanner>
    );
  }
  return null;
}
