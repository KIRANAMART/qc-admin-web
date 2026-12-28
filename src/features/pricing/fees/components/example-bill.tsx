'use client';

import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { AmountLine } from '../../settings/components/amount-line';
import { EXAMPLE_TOTALS, exampleBill, gstInside } from '../../settings/lib/example-bill';
import { wholeRupees } from '../../settings/lib/text';
import type { DeliveryFees, ExtraCharges } from '../../types';

export interface BillFees {
  delivery: DeliveryFees;
  charges: ExtraCharges;
}

/** What a customer in this place pays, with what is typed in the form. */
export function ExampleBill({
  place,
  gstPercent,
  start,
  saved,
  typed,
  waiting
}: {
  place: string;
  gstPercent: number;
  /** The item total that is chosen first. */
  start: (typeof EXAMPLE_TOTALS)[number];
  saved: BillFees;
  /** Null while something in the form is wrong. */
  typed: BillFees | null;
  /** Instead of the bill, while `typed` is null. */
  waiting: string;
}) {
  const [total, setTotal] = useState<number>(start);
  const bill = typed && exampleBill(total, typed.delivery, typed.charges);
  const before = exampleBill(total, saved.delivery, saved.charges).toPay;
  return (
    <InfoCard title='Example bill'>
      <div className='flex flex-col gap-3'>
        <p className='text-muted-foreground text-sm'>What a customer in this place pays: {place}</p>
        <div role='group' aria-label='Item total' className='flex gap-2'>
          {EXAMPLE_TOTALS.map((amount) => (
            <Button
              key={amount}
              type='button'
              variant={amount === total ? 'secondary' : 'outline'}
              className='flex-1'
              aria-pressed={amount === total}
              onClick={() => setTotal(amount)}
            >
              {wholeRupees(amount)}
            </Button>
          ))}
        </div>
        {!bill ? (
          <p className='text-muted-foreground text-sm'>{waiting}</p>
        ) : (
          <>
            <dl className='flex flex-col gap-2' aria-live='polite'>
              <AmountLine label='Item total'>{formatPaise(total)}</AmountLine>
              <AmountLine label='Delivery fee'>
                {bill.delivery === 0 ? <strong>Free</strong> : formatPaise(bill.delivery)}
              </AmountLine>
              {bill.smallCart > 0 && (
                <AmountLine label='Small cart fee'>{formatPaise(bill.smallCart)}</AmountLine>
              )}
              {bill.handling > 0 && (
                <AmountLine label='Handling fee'>{formatPaise(bill.handling)}</AmountLine>
              )}
              <AmountLine label='To pay' strong>
                {formatPaise(bill.toPay)}
              </AmountLine>
            </dl>
            {before !== bill.toPay && (
              <p className='text-muted-foreground text-sm'>
                With the saved fees: {formatPaise(before)}
              </p>
            )}
            {bill.toFree !== null && (
              <p className='bg-muted rounded-md px-3 py-2 text-sm'>
                Add {wholeRupees(bill.toFree)} more for free delivery
              </p>
            )}
            <p className='text-muted-foreground text-xs'>
              {bill.fees > 0
                ? `Fees include GST of ${formatPaise(gstInside(bill.fees, gstPercent))} (${gstPercent}%)`
                : 'No fees on this order'}
            </p>
          </>
        )}
      </div>
    </InfoCard>
  );
}
