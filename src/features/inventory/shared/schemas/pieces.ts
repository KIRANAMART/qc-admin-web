import { z } from 'zod';

export const MAX_PIECES = 9999;

/** "25" -> 25. Null when it is not a whole number from 0 to 9,999. */
export function readPieces(text: string): number | null {
  const clean = text.trim();
  if (!/^\d{1,5}$/.test(clean)) return null;
  const pieces = Number(clean);
  return pieces <= MAX_PIECES ? pieces : null;
}

export const LEVEL_PROBLEM = 'Enter a whole number from 0 to 9,999';

/** Empty means no warning. */
export const levelText = z
  .string()
  .refine((text) => text.trim() === '' || readPieces(text) !== null, LEVEL_PROBLEM);
