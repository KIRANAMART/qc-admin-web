import type { Coupon, CouponStatus, CouponTab, CouponValues, RuleScope } from '../../types';
import { listOf, wholeRupees } from '../../settings/lib/text';
import { DAY_END, DAY_START, longMoment, shortMoment } from './ist';

export const STATUS_LABELS: Record<CouponStatus, string> = {
  live: 'Live',
  starts_later: 'Starts later',
  used_up: 'Used up',
  ended: 'Ended',
  switched_off: 'Switched off'
};

/** The tab of the list that shows a coupon with this status. */
export const tabOf = (status: CouponStatus): Exclude<CouponTab, 'all'> =>
  status === 'live' || status === 'starts_later' ? status : 'finished';

/** What the API and the form have in common. */
export type Offer = Pick<
  CouponValues,
  'type' | 'amount_paise' | 'percent' | 'max_discount_paise' | 'min_order_paise'
>;

/** "₹50 off", "20% off, up to ₹100". */
export const discountText = ({
  type,
  amount_paise: amount,
  percent,
  max_discount_paise: max
}: Offer) =>
  type === 'flat'
    ? `${wholeRupees(amount ?? 0)} off`
    : `${percent ?? 0}% off, up to ${wholeRupees(max ?? 0)}`;

/** "₹50 off from ₹299"; without a minimum "₹50 off". */
export const offerText = (offer: Offer) =>
  offer.min_order_paise === 0
    ? discountText(offer)
    : `${discountText(offer)} from ${wholeRupees(offer.min_order_paise)}`;

/** "20 Dec to 5 Jan". */
export const validText = (
  { starts_at, ends_at }: Pick<Coupon, 'starts_at' | 'ends_at'>,
  now?: number
) => `${shortMoment(starts_at, DAY_START, now)} to ${shortMoment(ends_at, DAY_END, now)}`;

type Places = Pick<CouponValues, 'scope_type' | 'places'>;

export const placeNames = ({ scope_type: type, places }: Places) =>
  places.map(({ name, code }) => (type === 'store' ? `${name}, ${code}` : name));

const placesCount = ({ scope_type: type, places }: Places) =>
  `${places.length} ${type === 'store' ? 'stores' : 'cities'}`;

/** "All cities", "Bengaluru, Delhi", "3 cities". */
export const whereText = (coupon: Places) =>
  coupon.scope_type === 'all'
    ? 'All cities'
    : coupon.places.length > 2
      ? placesCount(coupon)
      : placeNames(coupon).join(coupon.scope_type === 'store' ? '; ' : ', ');

/** In a sentence: "all cities", "Bengaluru and Delhi", "these 3 stores". */
export const inPlaces = (type: RuleScope, names: string[]) =>
  type === 'all'
    ? 'all cities'
    : names.length > 2
      ? `these ${names.length} ${type === 'store' ? 'stores' : 'cities'}`
      : listOf(names);

const count = (n: number) => n.toLocaleString('en-IN');

/** "1,284 of 5,000", "96, no limit". */
export const usedText = ({
  used_count: used,
  total_limit: limit
}: Pick<Coupon, 'used_count' | 'total_limit'>) =>
  limit === null ? `${count(used)}, no limit` : `${count(used)} of ${count(limit)}`;

/** "once for each customer", "2 times for each customer"; null without a limit. */
export const perCustomerText = (limit: number | null) =>
  limit === null ? null : `${limit === 1 ? 'once' : `${limit} times`} for each customer`;

/** Why a coupon that was switched off can't come back; null when it can. */
export function cannotSwitchOn(
  {
    ends_at: end,
    used_count: used,
    total_limit: limit
  }: Pick<Coupon, 'ends_at' | 'used_count' | 'total_limit'>,
  now = Date.now()
): string | null {
  if (Date.parse(end) < now) return `It ended on ${longMoment(end, DAY_END, now)}`;
  return limit !== null && used >= limit ? 'Every use is taken' : null;
}
