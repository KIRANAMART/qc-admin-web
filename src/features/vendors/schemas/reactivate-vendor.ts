import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { internalNote } from './suspend-vendor';

/** The note is optional: one confirmation is enough. */
export const reactivateVendorSchema = z.object({ note: internalNote });

export type ReactivateVendorInput = z.input<typeof reactivateVendorSchema>;

export const toReactivateBody = (
  input: ReactivateVendorInput
): components['schemas']['ReactivateVendorRequest'] => ({ note: input.note.trim() || null });
