'use client';

import { useSelector } from '@tanstack/react-form';
import { Button } from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { useOrderForm } from '../hooks/use-order-form';
import type { FactsById } from '../lib/line-facts';
import { orderSum } from '../lib/order-money';

export function OrderSaveBar({
  facts,
  limitPaise,
  canApprove,
  saving,
  outdated,
  onDraft,
  onSend
}: {
  facts: FactsById;
  /** With GST. Above it somebody has to approve the order. */
  limitPaise: number;
  canApprove: boolean;
  saving: 'draft' | 'send' | null;
  outdated: boolean;
  onDraft: () => void;
  onSend: () => void;
}) {
  const form = useOrderForm();
  const lines = useSelector(form.store, ({ values }) => values.lines);
  const wrong = useSelector(form.store, (state) => state.submissionAttempts > 0 && !state.isValid);
  const sum = orderSum(lines, facts);
  const asks = sum.total > limitPaise && !canApprove;
  const disabled = saving !== null || outdated;
  return (
    <div className='bg-background sticky bottom-0 z-10 flex flex-col gap-3 border-t py-4 md:flex-row md:items-center'>
      <p role='status' className='flex-1 text-sm'>
        {text()}
      </p>
      <div className='flex gap-3'>
        <Button
          type='button'
          variant='outline'
          className='max-md:flex-1'
          loading={saving === 'draft'}
          disabled={disabled}
          onClick={onDraft}
        >
          Save draft
        </Button>
        <Button
          type='button'
          className='max-md:flex-1'
          loading={saving === 'send'}
          disabled={disabled}
          onClick={onSend}
        >
          {asks ? 'Ask for approval' : 'Send order'}
        </Button>
      </div>
    </div>
  );

  function text() {
    if (outdated) return 'Load the order again first.';
    if (wrong) return <strong>Some fields need a correction.</strong>;
    if (lines.length === 0) return 'Add at least one product.';
    if (asks) {
      return (
        <>
          <strong>Above {formatPaise(limitPaise)}.</strong> A city head or admin has to approve it
          before it goes out.
        </>
      );
    }
    return (
      <>
        {countOf(sum.products, 'product')}, {countOf(sum.pieces, 'piece')},{' '}
        <strong>{formatPaise(sum.total)}</strong>
      </>
    );
  }
}
