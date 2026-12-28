import { z } from 'zod';
import { readWholeRupees, toWholeRupees } from '../../shared/schemas/rupees';
import type { ExtraCharges } from '../../types';

export interface ChargesInput {
  smallCartOn: boolean;
  /** Rupees, as typed. */
  below: string;
  smallCartFee: string;
  handlingOn: boolean;
  handlingFee: string;
}

/** Largest amounts the backend takes, in rupees. */
const MAX = { below: 1000, smallCartFee: 200, handlingFee: 50 } as const;
type Amount = keyof typeof MAX;

const isAmount = (text: string, field: Amount) => {
  const paise = readWholeRupees(text);
  return paise !== null && paise > 0 && paise <= MAX[field] * 100;
};

/** Same rules as the backend's SaveChargesRequest. A fee that is off is not checked. */
export const chargesSchema = z
  .object({
    smallCartOn: z.boolean(),
    below: z.string(),
    smallCartFee: z.string(),
    handlingOn: z.boolean(),
    handlingFee: z.string()
  })
  .superRefine((input, check) => {
    const asked: Amount[] = [
      ...(input.smallCartOn ? (['below', 'smallCartFee'] as const) : []),
      ...(input.handlingOn ? (['handlingFee'] as const) : [])
    ];
    for (const field of asked) {
      if (isAmount(input[field], field)) continue;
      check.addIssue({
        code: 'custom',
        path: [field],
        message: `Enter 1 to ${MAX[field].toLocaleString('en-IN')}, whole rupees`
      });
    }
  });

export const chargesToInput = (fees: ExtraCharges): ChargesInput => ({
  smallCartOn: fees.small_cart_on,
  below: toWholeRupees(fees.small_cart_below_paise),
  smallCartFee: toWholeRupees(fees.small_cart_fee_paise),
  handlingOn: fees.handling_on,
  handlingFee: toWholeRupees(fees.handling_fee_paise)
});

/** Null while something is wrong. A fee that is off keeps its saved amount when the typed one is no amount. */
export function readCharges(input: ChargesInput, saved: ExtraCharges): ExtraCharges | null {
  if (!chargesSchema.safeParse(input).success) return null;
  const amount = (field: Amount, otherwise: number) =>
    isAmount(input[field], field) ? (readWholeRupees(input[field]) ?? otherwise) : otherwise;
  return {
    small_cart_on: input.smallCartOn,
    small_cart_below_paise: amount('below', saved.small_cart_below_paise),
    small_cart_fee_paise: amount('smallCartFee', saved.small_cart_fee_paise),
    handling_on: input.handlingOn,
    handling_fee_paise: amount('handlingFee', saved.handling_fee_paise)
  };
}
