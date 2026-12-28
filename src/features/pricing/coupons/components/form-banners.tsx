import Link from 'next/link';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { wholeRupees } from '../../settings/lib/text';
import { newCouponHref } from '../../shared/lib/paths';
import type { Coupon } from '../../types';
import type { Offer } from '../lib/coupon-text';
import { DAY_END, longMoment } from '../lib/ist';
import { veryHigh } from '../lib/preview';

/** Above a saved coupon: why some fields are locked, or why it does not work now. */
export function SavedCouponBanner({ coupon, canCopy }: { coupon: Coupon; canCopy: boolean }) {
  const { id, status, used_count: used, offer_locked: locked } = coupon;
  if (status === 'used_up') {
    return (
      <AuthBanner tone='warning'>
        <strong>This coupon is used up.</strong> {countOf(used, 'order')} used it. Raise the total
        to let more customers use it.
      </AuthBanner>
    );
  }
  if (status === 'ended') {
    return (
      <AuthBanner tone='warning'>
        <strong>This coupon ended on {longMoment(coupon.ends_at, DAY_END)}.</strong> With a later
        end it works again.
      </AuthBanner>
    );
  }
  return (
    <>
      {status === 'switched_off' && (
        <AuthBanner tone='warning'>
          <strong>This coupon is switched off.</strong> Nobody can use it until it is switched on in
          the list.
        </AuthBanner>
      )}
      {locked && (
        <AuthBanner tone='info'>
          <p>
            <strong>
              {used > 0
                ? `${countOf(used, 'order')} used this coupon.`
                : 'Customers used this coupon.'}
            </strong>{' '}
            Code, discount, minimum and start stay as they are.
            {canCopy && (
              <>
                {' '}
                For other values,{' '}
                <Link href={newCouponHref(id)} className='font-medium underline'>
                  make a copy
                </Link>
                .
              </>
            )}
          </p>
        </AuthBanner>
      )}
    </>
  );
}

/** Allowed, but mostly a mistake. */
export function HighDiscountBanner({ offer }: { offer: Offer | null }) {
  const high = offer && veryHigh(offer);
  if (!high) return null;
  return (
    <AuthBanner tone='warning'>
      <strong>
        A {wholeRupees(high.items)} order gets {wholeRupees(high.off)} off, that is {high.percent}%.
      </strong>{' '}
      Check the amounts. You can still save it.
    </AuthBanner>
  );
}
