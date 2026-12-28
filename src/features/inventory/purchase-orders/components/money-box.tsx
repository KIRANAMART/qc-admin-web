import { formatPaise } from '@/features/products/lib/money';

/** Goods, GST and total of an order. */
export function MoneyBox({ goods, gst, total }: { goods: number; gst: number; total: number }) {
  return (
    <dl
      aria-label='Total of the order'
      className='bg-muted/50 grid grid-cols-2 gap-y-1.5 rounded-lg border p-3 text-sm tabular-nums'
    >
      <dt>Goods</dt>
      <dd className='text-right'>{formatPaise(goods)}</dd>
      <dt>GST</dt>
      <dd className='text-right'>{formatPaise(gst)}</dd>
      <dt className='font-semibold'>Order total</dt>
      <dd className='text-right font-semibold'>{formatPaise(total)}</dd>
    </dl>
  );
}
