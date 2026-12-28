import { z } from 'zod';
import { readPercent } from '../../rules/schemas/price-rule';
import { note } from '../../settings/schemas/note';
import type { PickedVendor } from '../types';

export const MAX_RATE = 50;

/** "14.5" -> 14.5. Null when it is empty, above 50 or no percentage. */
export function readRate(text: string): number | null {
  const percent = readPercent(text);
  return percent !== null && percent <= MAX_RATE ? percent : null;
}

const percent = z
  .string()
  .refine((text) => readRate(text) !== null, `Enter 0 to ${MAX_RATE}, up to 2 decimals`);

export const defaultRateSchema = z.object({ percent, note });

export interface VendorRateInput {
  vendor: PickedVendor | null;
  percent: string;
  note: string;
}

export const vendorRateSchema = z.object({
  vendor: z
    .object({ id: z.string(), name: z.string(), number: z.string() })
    .nullable()
    .refine((vendor) => vendor !== null, 'Pick a vendor'),
  percent,
  note
});
