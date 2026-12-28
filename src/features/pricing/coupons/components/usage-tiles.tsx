import { Skeleton } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { wholeRupees } from '../../settings/lib/text';
import type { UsageNumbers } from '../../types';

const shareOf = ({ discount_paise: discount, item_total_paise: items }: UsageNumbers) =>
  items === 0
    ? '0%'
    : `${((discount * 100) / items).toLocaleString('en-IN', { maximumFractionDigits: 1 })}%`;

/** The four numbers of these days: one coupon or all of them. */
export function UsageTiles({ usage, faded }: { usage: UsageNumbers | undefined; faded: boolean }) {
  if (!usage) {
    return (
      <div role='status' aria-label='Loading numbers' className={GRID}>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className='h-28' />
        ))}
      </div>
    );
  }
  const tiles = [
    ['Orders with a coupon', usage.orders.toLocaleString('en-IN'), 'Without cancelled ones'],
    ['Discount given', wholeRupees(usage.discount_paise), `${shareOf(usage)} of the item total`],
    ['Item total', wholeRupees(usage.item_total_paise), 'Of these orders, before the coupon'],
    ['Given back', usage.given_back.toLocaleString('en-IN'), 'Orders that were cancelled']
  ] as const;
  return (
    <dl aria-label='Coupon usage' className={cn(GRID, 'transition-opacity', faded && 'opacity-60')}>
      {tiles.map(([label, value, hint]) => (
        <div key={label} className='flex flex-col rounded-lg border p-3 sm:p-4'>
          <dt className='order-2 text-sm font-medium'>{label}</dt>
          <dd className='text-xl font-semibold tabular-nums sm:text-2xl'>{value}</dd>
          <dd className='text-muted-foreground order-3 text-xs'>{hint}</dd>
        </div>
      ))}
    </dl>
  );
}

const GRID = 'grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4';
