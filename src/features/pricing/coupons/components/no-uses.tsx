import Link from 'next/link';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { cn } from '@/lib/utils';
import { couponHref } from '../../shared/lib/paths';
import type { Coupon } from '../../types';
import { DAY_START, isAhead, longMoment } from '../lib/ist';
import type { ReportRange } from '../lib/url-state';

/** "Never used" is another thing than "not in these days": there another period may help. */
export function NoUses({
  coupon,
  range,
  onLongerPeriod
}: {
  coupon?: Coupon;
  range: ReportRange;
  onLongerPeriod: () => void;
}) {
  if (coupon && !coupon.offer_locked) {
    return (
      <EmptyPanel
        title='Nobody has used it yet'
        text={
          isAhead(coupon.starts_at)
            ? `${coupon.code} starts on ${longMoment(coupon.starts_at, DAY_START)}.`
            : 'Orders show up here as soon as a customer uses it.'
        }
      >
        <Link href={couponHref(coupon.id)} className={cn(buttonVariants({ variant: 'outline' }))}>
          Open coupon
        </Link>
      </EmptyPanel>
    );
  }
  const when = range === 'today' ? 'today' : 'in these days';
  return (
    <EmptyPanel
      title={coupon ? `${coupon.code} was not used ${when}` : `No coupon was used ${when}`}
      text='Pick a longer period, or another place.'
    >
      {range !== '30d' && (
        <Button variant='outline' onClick={onLongerPeriod}>
          Show last 30 days
        </Button>
      )}
    </EmptyPanel>
  );
}
