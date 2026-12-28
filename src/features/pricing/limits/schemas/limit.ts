import { z } from 'zod';
import type { VendorLimit } from '../../types';

export interface LimitInput {
  category: string;
  percent: string;
}

/** "20" -> 20; null when it is no whole number of 1 to 90. */
export function readLimit(text: string): number | null {
  const plain = text.trim().replace(/\s*%$/, '');
  const percent = /^\d{1,2}$/.test(plain) ? Number(plain) : 0;
  return percent >= 1 && percent <= 90 ? percent : null;
}

export const limitSchema = z.object({
  category: z.string().min(1, 'Pick a category'),
  percent: z.string().refine((text) => readLimit(text) !== null, 'Enter 1 to 90, whole numbers')
});

/** The default limit has no category; any text passes, it is never sent. */
export const limitToInput = (limit?: VendorLimit): LimitInput => ({
  category: limit ? (limit.category_id ?? 'default') : '',
  percent: limit ? String(limit.max_discount_percent) : ''
});
