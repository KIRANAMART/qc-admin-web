import type { DeliveryFees, ExtraCharges } from '../../types';

/** Item totals to try, in paise. */
export const EXAMPLE_TOTALS = [8_000, 15_000, 30_000] as const;

export interface BillLines {
  delivery: number;
  smallCart: number;
  handling: number;
  fees: number;
  toPay: number;
  /** Still to add for free delivery. Null: free already, or never. */
  toFree: number | null;
}

/** The last step that does not start above the item total. */
export function deliveryFee({ slabs, free_from_paise: free }: DeliveryFees, total: number) {
  if (free !== null && total >= free) return 0;
  return slabs.findLast(({ from_paise: from }) => from <= total)?.fee_paise ?? 0;
}

/**
 * Only the preview for staff. What a customer pays is always worked out by the backend (KAN-444);
 * the rules are the same: item total with GST, before a coupon.
 */
export function exampleBill(
  total: number,
  delivery: DeliveryFees,
  charges: ExtraCharges
): BillLines {
  const fee = deliveryFee(delivery, total);
  const smallCart =
    charges.small_cart_on && total < charges.small_cart_below_paise
      ? charges.small_cart_fee_paise
      : 0;
  const handling = charges.handling_on ? charges.handling_fee_paise : 0;
  const fees = fee + smallCart + handling;
  const free = delivery.free_from_paise;
  return {
    delivery: fee,
    smallCart,
    handling,
    fees,
    toPay: total + fees,
    toFree: free !== null && total < free ? free - total : null
  };
}

/** The GST that is inside an amount. */
export const gstInside = (paise: number, percent: number) =>
  Math.round((paise * percent) / (100 + percent));
