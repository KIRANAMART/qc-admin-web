'use client';

import { revalidateLogic } from '@tanstack/react-form';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { z } from 'zod';
import { Button, buttonVariants, toast } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { useOrder } from '../../purchase-orders/api/use-order';
import { Tiles } from '../../shared/components/tiles';
import { inwardHref, receiptHref } from '../../shared/lib/paths';
import type { BuyingAbilities, GoodsReceiptDetail } from '../../types';
import { useFinishReceipt } from '../api/use-finish-receipt';
import { deliveryValue } from '../lib/delivery-value';
import { keptOf, openOf } from '../lib/line-state';
import { ReceiptLines } from './receipt-lines';
import { RestChoice } from './rest-choice';

/** Up to this much is rounding. */
const SAME_PAISE = 100;

const restSchema = z.object({ rest: z.enum(['later', 'never']) });

export function FinishView({
  detail: { receipt, lines },
  receiptKey,
  abilities,
  onReload
}: {
  detail: GoodsReceiptDetail;
  receiptKey: string;
  abilities: BuyingAbilities;
  onReload: () => void;
}) {
  const router = useRouter();
  const finish = useFinishReceipt(receiptKey);
  // The delivery itself has no prices before it is finished.
  const order = useOrder(receipt.purchase_order.id, abilities.canViewOrders);
  const [problem, setProblem] = useState<(Problem & { lineId?: string }) | null>(null);
  const form = useAppForm({
    defaultValues: { rest: 'later' } as z.infer<typeof restSchema>,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: restSchema },
    onSubmit: ({ value }) => send(value.rest === 'later')
  });

  const kept = lines.reduce((sum, line) => sum + keptOf(line), 0);
  const missing = lines.reduce(
    (sum, { expected, came }) => sum + Math.max(0, expected - (came ?? 0)),
    0
  );
  const open = lines.reduce((sum, line) => sum + openOf(line), 0);
  const notCounted = lines.filter(({ came }) => came === null);
  const value = order.data ? deliveryValue(lines, order.data.lines) : null;
  const invoice = receipt.invoice_total_paise;
  const differs = value !== null && invoice !== null && Math.abs(invoice - value) > SAME_PAISE;
  const ready = notCounted.length === 0 && receipt.invoice_number !== null;

  return (
    <PageContainer pageTitle='Check and finish' pageDescription={receipt.number}>
      <form
        noValidate
        aria-label='Check and finish'
        className='flex flex-1 flex-col gap-4'
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        {problem && (
          <AuthBanner tone='error' requestId={problem.requestId}>
            <p>
              {problem.message}{' '}
              {problem.lineId && (
                <Link
                  href={receiptHref(receipt.number, { line: problem.lineId })}
                  className='font-medium underline underline-offset-4'
                >
                  Open the product
                </Link>
              )}
            </p>
          </AuthBanner>
        )}
        {!ready && (
          <AuthBanner tone='warning'>
            {notCounted.length > 0
              ? `${countOf(notCounted.length, 'product')} ${notCounted.length === 1 ? 'is' : 'are'} not counted yet.`
              : 'The invoice number is missing.'}{' '}
            Go back to counting first.
          </AuthBanner>
        )}
        <Tiles
          label='The delivery in numbers'
          tiles={[
            {
              label: 'Into the stock',
              value: kept.toLocaleString('en-IN'),
              hint: countOf(lines.filter((line) => keptOf(line) > 0).length, 'product')
            },
            {
              label: 'Refused',
              value: receipt.refused_pieces.toLocaleString('en-IN'),
              hint: 'Go back with the driver'
            },
            {
              label: 'Missing',
              value: missing.toLocaleString('en-IN'),
              hint: missing === 0 ? 'Everything came' : 'Did not come'
            },
            ...(value === null
              ? []
              : [{ label: 'Worth, with GST', value: formatPaise(value), hint: 'At order prices' }])
          ]}
        />
        {differs && (
          <AuthBanner tone='warning'>
            <p>
              <strong>
                The invoice says {formatPaise(invoice)}, the goods that came are worth{' '}
                {formatPaise(value)}.
              </strong>{' '}
              Check if missing or refused pieces are on the invoice. You can finish anyway, the
              difference is saved.
            </p>
          </AuthBanner>
        )}
        <ReceiptLines lines={lines} />
        {open > 0 && (
          <form.AppField name='rest'>
            {() => <RestChoice lines={lines} disabled={finish.isPending} />}
          </form.AppField>
        )}
        <InfoCard title='What changes when you finish'>
          <ul className='flex list-disc flex-col gap-1 pl-5 text-sm'>
            <li>
              {countOf(kept, 'piece')} {kept === 1 ? 'goes' : 'go'} into the stock and can be sold
              at once.
            </li>
            <li>The buying cost of these products becomes the price of this order.</li>
            {receipt.refused_pieces > 0 && (
              <li>
                {countOf(receipt.refused_pieces, 'refused piece')}{' '}
                {receipt.refused_pieces === 1 ? 'is' : 'are'} not paid. Write it on the paper of the
                driver.
              </li>
            )}
          </ul>
        </InfoCard>
        <div className='bg-background sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-3 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-sm'>This can&apos;t be undone, only corrected with an adjustment.</p>
          <div className='flex gap-2'>
            <Link
              href={receiptHref(receipt.number)}
              className={cn(buttonVariants({ variant: 'outline' }), 'h-11 flex-1')}
            >
              Back to counting
            </Link>
            <Button
              type='submit'
              className='h-11 flex-1'
              disabled={!ready || finish.isPending}
              loading={finish.isPending}
            >
              Finish
            </Button>
          </div>
        </div>
      </form>
    </PageContainer>
  );

  async function send(comesLater: boolean) {
    setProblem(null);
    try {
      const { receipt: done } = await finish.mutateAsync(open > 0 ? comesLater : null);
      toast.success(
        `${countOf(done.pieces, 'piece')} ${done.pieces === 1 ? 'is' : 'are'} in the stock`,
        {
          action: {
            label: 'Next order',
            onClick: () => router.push(inwardHref({ store: done.store.code }))
          }
        }
      );
      router.replace(receiptHref(done.number));
    } catch (error) {
      const ids = error instanceof ApiError ? error.details.line_ids : null;
      const [first] = Array.isArray(ids) ? ids : [];
      setProblem({
        ...toProblem(error, 'Not finished. Nothing went into the stock. Try again.'),
        lineId: typeof first === 'string' ? first : undefined
      });
      // Somebody else counted meanwhile, or finished it.
      if (error instanceof ApiError && error.status === 409) onReload();
    }
  }
}
