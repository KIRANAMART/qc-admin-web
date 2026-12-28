import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatPaise } from '@/features/products/lib/money';
import { signedPaise } from '../../shared/lib/text';
import type { StockItemDetail } from '../../types';
import type { previewOf } from '../schemas/adjustment';

const count = (n: number) => n.toLocaleString('en-IN');

/** What the numbers become, before anything is saved. */
export function AdjustPreview({
  detail,
  preview
}: {
  detail: StockItemDetail;
  preview: NonNullable<ReturnType<typeof previewOf>>;
}) {
  const { stock_item: stock, value_basis: basis, approval_above_paise: limit } = detail;
  const { change, valuePaise: value } = preview;
  const rows: [label: string, before: string | null, after: string][] = [
    ['On hand', count(stock.on_hand), count(preview.onHand)],
    ['Available', count(stock.available), count(preview.available)],
    [
      basis === 'mrp' ? 'Value at MRP' : 'Value at buying cost',
      null,
      value === null ? 'Not known' : signedPaise(change > 0 ? value : -value)
    ]
  ];
  return (
    <>
      <dl
        role='status'
        aria-label='What changes'
        className='bg-muted grid gap-1.5 rounded-lg border px-3 py-2.5 text-sm'
      >
        {rows.map(([label, before, after]) => (
          <div key={label} className='flex justify-between gap-3'>
            <dt>{label}</dt>
            <dd className='tabular-nums'>
              {before !== null && (
                <>
                  {before} <span aria-label='becomes'>→</span>{' '}
                </>
              )}
              <strong>{after}</strong>
            </dd>
          </div>
        ))}
      </dl>
      {preview.needsApproval && (
        <AuthBanner tone='info'>
          <p>
            <strong>
              {value === null
                ? 'Nobody knows what a piece costs, so somebody else has to approve it.'
                : `Above ${formatPaise(limit)}, so somebody else has to approve it.`}
            </strong>{' '}
            {change < 0
              ? `Until then the ${count(preview.pieces)} pieces are not sold.`
              : 'Until then nothing is added.'}
          </p>
        </AuthBanner>
      )}
    </>
  );
}
