import Link from 'next/link';
import { Badge } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { PrintButton } from '@/components/print-button';
import { formatWhen } from '@/features/audit-log/lib/format';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { FactList } from '../../shared/components/fact-list';
import { Tiles } from '../../shared/components/tiles';
import { purchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities, GoodsReceiptDetail } from '../../types';
import { openOf } from '../lib/line-state';
import { ReceiptLines } from './receipt-lines';

const LOOKS = {
  counting: { label: 'Receiving', variant: 'info' },
  finished: { label: 'Received', variant: 'success' },
  thrown_away: { label: 'Thrown away', variant: 'outline' }
} as const;

/** A delivery that can't be changed: it is finished, thrown away, or this person only looks. */
export function ReceiptResult({
  detail: { receipt, lines },
  abilities,
  endedMeanwhile
}: {
  detail: GoodsReceiptDetail;
  abilities: BuyingAbilities;
  /** Somebody else ended it while it was open here. */
  endedMeanwhile: boolean;
}) {
  const { status, ended_by_name: by, rest_comes_later: later } = receipt;
  const open = lines.reduce((sum, line) => sum + openOf(line), 0);
  const finished = status === 'finished';
  return (
    <PageContainer
      pageTitle={receipt.supplier.name}
      pageDescription={receipt.number}
      pageHeaderAction={
        <div className='flex items-center gap-2'>
          <Badge variant={LOOKS[status].variant}>{LOOKS[status].label}</Badge>
          {finished && <PrintButton />}
        </div>
      }
    >
      <div className='flex flex-col gap-4'>
        {endedMeanwhile && (
          <AuthBanner tone='warning'>
            <p>
              <strong>
                {by ?? 'Somebody else'} {finished ? 'finished' : 'stopped'} this delivery in the
                meantime.
              </strong>{' '}
              {finished ? 'The goods are in the stock.' : 'Nothing went into the stock.'}
            </p>
          </AuthBanner>
        )}
        {status !== 'thrown_away' && (
          <Tiles
            label='The delivery in numbers'
            tiles={[
              {
                label: finished ? 'Into the stock' : 'Counted so far',
                value: receipt.pieces.toLocaleString('en-IN'),
                hint: countOf(receipt.products, 'product')
              },
              {
                label: 'Refused',
                value: receipt.refused_pieces.toLocaleString('en-IN'),
                hint: 'Went back with the driver'
              },
              ...(finished
                ? [
                    {
                      label: 'Still open',
                      value: open.toLocaleString('en-IN'),
                      hint:
                        open === 0
                          ? 'Everything came'
                          : later
                            ? 'Come later'
                            : 'Missing or refused, order closed'
                    },
                    {
                      label: 'Worth, with GST',
                      value: receipt.value_paise === null ? '-' : formatPaise(receipt.value_paise),
                      hint: 'At order prices'
                    }
                  ]
                : [])
            ]}
          />
        )}
        <ReceiptLines lines={lines} />
        <div className='grid items-start gap-4 lg:grid-cols-2'>
          <InfoCard title='What happened'>
            <ol className='flex flex-col gap-3 text-sm'>
              {receipt.ended_at && (
                <Event
                  who={by ?? 'System'}
                  what={
                    finished
                      ? `finished, ${countOf(receipt.pieces, 'piece')} into the stock`
                      : 'threw it away'
                  }
                  at={receipt.ended_at}
                />
              )}
              <Event
                who={receipt.started_by_name}
                what='started to receive'
                at={receipt.started_at}
              />
            </ol>
          </InfoCard>
          <InfoCard title='Delivery'>
            <FactList
              facts={[
                [
                  'Order',
                  abilities.canViewOrders ? (
                    <Link
                      href={purchaseOrderHref(receipt.purchase_order.number)}
                      className='underline underline-offset-4'
                    >
                      {receipt.purchase_order.number}
                    </Link>
                  ) : (
                    receipt.purchase_order.number
                  )
                ],
                ['Store', storeName(receipt.store)],
                [
                  'Invoice',
                  receipt.invoice_number &&
                    [
                      receipt.invoice_number,
                      receipt.invoice_date && formatDate(receipt.invoice_date)
                    ]
                      .filter(Boolean)
                      .join(', ')
                ],
                ['Invoice total', invoiceTotal()]
              ]}
            />
          </InfoCard>
        </div>
      </div>
    </PageContainer>
  );

  function invoiceTotal() {
    const { invoice_total_paise: total, invoice_difference_paise: off } = receipt;
    if (total === null) return null;
    if (!finished) return formatPaise(total);
    return off === null
      ? `${formatPaise(total)}, fits`
      : `${formatPaise(total)}, ${formatPaise(Math.abs(off))} ${off > 0 ? 'more' : 'less'} than what came`;
  }
}

const Event = ({ who, what, at }: { who: string; what: string; at: string }) => (
  <li className='flex flex-col'>
    <span>
      <strong className='font-medium'>{who}</strong> {what}
    </span>
    <span className='text-muted-foreground text-xs'>{formatWhen(at)}</span>
  </li>
);
