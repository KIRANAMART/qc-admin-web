import { cn } from '@/lib/utils';
import type { Coupon } from '../../types';
import { usedText } from '../lib/coupon-text';

/** "1,284 of 5,000", with a bar that turns amber when every use is taken. */
export function UsedBar({ coupon }: { coupon: Pick<Coupon, 'used_count' | 'total_limit'> }) {
  const { used_count: used, total_limit: limit } = coupon;
  const percent = limit ? Math.min(100, (used * 100) / limit) : 0;
  return (
    <span className='flex flex-col gap-1.5'>
      <span className='tabular-nums'>{usedText(coupon)}</span>
      {limit !== null && (
        <span aria-hidden='true' className='bg-muted h-1 w-28 overflow-hidden rounded-full'>
          <span
            className={cn('block h-full', percent === 100 ? 'bg-warning' : 'bg-primary')}
            style={{ width: `${percent}%` }}
          />
        </span>
      )}
    </span>
  );
}
