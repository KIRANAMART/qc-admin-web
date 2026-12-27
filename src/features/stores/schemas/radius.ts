import { z } from 'zod';

export const MIN_RADIUS_KM = 0.5;
export const MAX_RADIUS_KM = 10;
export const RADIUS_STEP_KM = 0.1;
export const SUGGESTED_RADIUS_KM = 3;

/** STR-W3.1: the typed radius, same rule and message as the backend. */
export const radiusSchema = z
  .string()
  .trim()
  .refine((text) => {
    const km = Number(text);
    return /^\d+(\.\d)?$/.test(text) && km >= MIN_RADIUS_KM && km <= MAX_RADIUS_KM;
  }, 'Enter 0.5 to 10 km, in steps of 0.1.');

export const radiusText = (km: number) => km.toFixed(1);

/** The nearest radius that can be saved, for a handle dragged anywhere. */
export const nearestRadius = (km: number) =>
  Math.round(Math.min(MAX_RADIUS_KM, Math.max(MIN_RADIUS_KM, km)) * 10) / 10;

/** The number in the field, or null while it is empty or wrong. */
export function parseRadius(text: string): number | null {
  const result = radiusSchema.safeParse(text);
  return result.success ? Number(result.data) : null;
}
