import type { Offer } from './coupon-text';

// Only for the preview while staff fill in the form. What a customer gets is worked out by the backend.

const RUPEE = 100;

/** A percentage goes down to whole rupees, then the maximum counts. */
export function discountOn(offer: Offer, itemsPaise: number): number {
  if (itemsPaise < offer.min_order_paise) return 0;
  if (offer.type === 'flat') return Math.min(offer.amount_paise ?? 0, itemsPaise);
  const part = Math.floor((itemsPaise * (offer.percent ?? 0)) / (100 * RUPEE)) * RUPEE;
  return Math.min(part, offer.max_discount_paise ?? part);
}

/** An order like many: ₹400, or a little more than the minimum. */
export function exampleItems(minPaise: number): number {
  const usual = 400 * RUPEE;
  if (minPaise === 0) return usual;
  if (minPaise < 100 * RUPEE) return minPaise;
  const step = 50 * RUPEE;
  return minPaise <= usual ? usual : Math.ceil(minPaise / step) * step + step;
}

/** From which item total a percentage does not grow any more; null for a fixed amount. */
export const staysFrom = ({ type, percent, max_discount_paise: max }: Offer) =>
  type === 'percent' && percent && max ? Math.ceil(max / percent) * 100 : null;

/** The most one order can cost us. */
export const largestDiscount = (offer: Offer) =>
  (offer.type === 'flat' ? offer.amount_paise : offer.max_discount_paise) ?? 0;

const HIGH_PERCENT = 50;

/** The smallest order that can use it, when it gets half or more of its value off; else null. */
export function veryHigh(offer: Offer): { items: number; off: number; percent: number } | null {
  const items = offer.min_order_paise;
  if (items === 0) return null;
  const off = discountOn(offer, items);
  const percent = Math.round((off * 100) / items);
  return percent >= HIGH_PERCENT ? { items, off, percent } : null;
}
