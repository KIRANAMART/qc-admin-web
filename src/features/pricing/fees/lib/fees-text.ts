import { wholeRupees, type ChangeLine } from '../../settings/lib/text';
import type { DeliveryFees, ExtraCharges, FeeChange } from '../../types';

/** "₹25, from ₹99 ₹15, free from ₹199". */
export function deliveryText({ slabs, free_from_paise: free }: DeliveryFees): string {
  const steps = slabs.map(({ from_paise: from, fee_paise: fee }, i) =>
    i === 0 ? wholeRupees(fee) : `from ${wholeRupees(from)} ${wholeRupees(fee)}`
  );
  return [...steps, free === null ? 'never free' : `free from ${wholeRupees(free)}`].join(', ');
}

const allSteps = ({ slabs }: DeliveryFees) =>
  slabs
    .map(({ from_paise: from, fee_paise: fee }) => `${wholeRupees(fee)} from ${wholeRupees(from)}`)
    .join(', ');
const freeFrom = ({ free_from_paise: from }: DeliveryFees) =>
  from === null ? 'never' : wholeRupees(from);

/** Value by value while the steps start at the same amounts, else all steps at once. */
export function deliveryLines(before: DeliveryFees, after: DeliveryFees): ChangeLine[] {
  const sameSteps =
    before.slabs.length === after.slabs.length &&
    before.slabs.every(({ from_paise: from }, i) => from === after.slabs[i]?.from_paise);
  return [
    ...(sameSteps
      ? after.slabs.map(({ from_paise: from, fee_paise: fee }, i) => {
          const next = after.slabs[1]?.from_paise;
          return {
            label:
              i > 0
                ? `Order from ${wholeRupees(from)}`
                : next === undefined
                  ? 'Delivery fee'
                  : `Order below ${wholeRupees(next)}`,
            before: wholeRupees(before.slabs[i]?.fee_paise ?? 0),
            after: wholeRupees(fee)
          };
        })
      : [{ label: 'Steps', before: allSteps(before), after: allSteps(after) }]),
    { label: 'Free delivery from', before: freeFrom(before), after: freeFrom(after) }
  ];
}

const smallCart = (fees: ExtraCharges) =>
  fees.small_cart_on
    ? `${wholeRupees(fees.small_cart_fee_paise)} below ${wholeRupees(fees.small_cart_below_paise)}`
    : 'off';
const handling = (fees: ExtraCharges) =>
  fees.handling_on ? wholeRupees(fees.handling_fee_paise) : 'off';

/** "Small cart ₹20 below ₹99, handling ₹5". */
export const chargesText = (fees: ExtraCharges) =>
  `Small cart ${smallCart(fees)}, handling ${handling(fees)}`;

export const chargesLines = (before: ExtraCharges, after: ExtraCharges): ChangeLine[] => [
  { label: 'Small cart fee', before: smallCart(before), after: smallCart(after) },
  { label: 'Handling fee', before: handling(before), after: handling(after) }
];

/** A bigger order that pays a higher fee; mostly a mistake. */
export function risingStep({ slabs }: DeliveryFees) {
  const i = slabs.findIndex((step, at) => at > 0 && step.fee_paise > slabs[at - 1]!.fee_paise);
  return i < 0 ? null : { from: slabs[i]!, before: slabs[i - 1]! };
}

/** An order with free delivery that still pays for a small cart. */
export const smallCartAboveFree = (
  charges: ExtraCharges,
  { free_from_paise: free }: DeliveryFees
) =>
  charges.small_cart_on && free !== null && charges.small_cart_below_paise > free ? free : null;

/** What a line of the history changed, in words. */
export function feeChangeDetails(change: FeeChange): string[] {
  const {
    delivery_before: oldDelivery,
    delivery_after: delivery,
    charges_before: oldCharges,
    charges_after: charges
  } = change;
  if (change.action === 'changed') {
    const lines = delivery
      ? oldDelivery && deliveryLines(oldDelivery, delivery)
      : charges && oldCharges && chargesLines(oldCharges, charges);
    if (lines) {
      return lines
        .filter(({ before, after }) => before !== after)
        .map(({ label, before, after }) => `${label}: ${before} → ${after}`);
    }
  }
  return delivery ? [deliveryText(delivery)] : charges ? [chargesText(charges)] : [];
}
