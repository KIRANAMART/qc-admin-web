import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { AmountLine } from '../../settings/components/amount-line';
import { EXAMPLE_SALE, payout } from '../lib/payout';
import { percentText } from '../lib/rate-text';

/** What a vendor keeps from items sold for ₹500. */
export function PayoutExample({
  percent,
  gstPercent,
  saved
}: {
  percent: number;
  gstPercent: number;
  /** The rate that counts now, while another one is typed. */
  saved?: number;
}) {
  const { commission, gst, vendorGets } = payout(EXAMPLE_SALE, percent, gstPercent);
  return (
    <InfoCard title='Example for a vendor'>
      <div className='flex flex-col gap-3'>
        <dl className='flex flex-col gap-2'>
          <AmountLine label='Items sold'>{formatPaise(EXAMPLE_SALE)}</AmountLine>
          <AmountLine label={`Commission, ${percentText(percent)}`}>
            - {formatPaise(commission)}
          </AmountLine>
          <AmountLine label={`GST on commission, ${gstPercent}%`}>- {formatPaise(gst)}</AmountLine>
          <AmountLine label='Vendor gets' strong>
            {formatPaise(vendorGets)}
          </AmountLine>
        </dl>
        {saved !== undefined && saved !== percent && (
          <p className='text-muted-foreground text-sm'>
            With the saved rate: {formatPaise(payout(EXAMPLE_SALE, saved, gstPercent).vendorGets)}
          </p>
        )}
        <p className='text-muted-foreground text-xs'>
          Before tax collected for the government and before refunds. The statement shows them.
        </p>
      </div>
    </InfoCard>
  );
}
