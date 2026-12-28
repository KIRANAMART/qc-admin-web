import { z } from 'zod';
import { toPaise } from '@/features/products/lib/money';

// The only place where typed rupees become paise (KAN-445). Everything else works with whole paise.

export const WRONG_AMOUNT = 'Use rupees with up to 2 decimals, like 32.50';

/** Commas only where Indian numbers have them: "1,234.50" is fine, "39,50" may mean 39.50 or 3950. */
const GROUPED = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d{1,2})?$/;

/** "32.50" -> 3250. Null when it is empty, zero or no amount. */
export function readRupees(text: string): number | null {
  if (text.includes(',') && !GROUPED.test(text.trim())) return null;
  const paise = toPaise(text);
  return paise === null || paise === 0 ? null : paise;
}

/** Fees and limits: "25" -> 2500, "0" -> 0. Null when it is empty or has paise ("5.50"). */
export function readWholeRupees(text: string): number | null {
  if (text.includes(',') && !GROUPED.test(text.trim())) return null;
  const paise = toPaise(text);
  return paise === null || paise % 100 !== 0 ? null : paise;
}

/** 2500 -> "25", as typed in a box for whole rupees. */
export const toWholeRupees = (paise: number) => String(Math.round(paise / 100));

/** A price box that has to be filled in. The form keeps the text; readRupees gives the paise. */
export const rupees = z.string().refine((text) => readRupees(text) !== null, WRONG_AMOUNT);

/** The same for a box that may stay empty. */
export const optionalRupees = (message = 'Enter an amount above 0, like 28.00') =>
  z.string().refine((text) => text.trim() === '' || readRupees(text) !== null, message);
