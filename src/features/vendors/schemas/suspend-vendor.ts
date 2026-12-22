import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { SUSPEND_REASON_LABELS } from '../lib/labels';
import type { SuspendReason } from '../types';

export const NOTE_MAX = 300;

const isReason = (value: string): value is SuspendReason => value in SUSPEND_REASON_LABELS;

export const needsNote = (reason: string) => reason === 'other';

export const internalNote = z.string().trim().max(NOTE_MAX, `Use up to ${NOTE_MAX} letters`);

/** Same rules as the backend's SuspendVendorRequest. */
export const suspendVendorSchema = z
  .object({
    reason: z.string().refine(isReason, 'Pick a reason'),
    note: internalNote
  })
  .refine((input) => !needsNote(input.reason) || input.note !== '', {
    path: ['note'],
    message: 'Write a note when the reason is Other'
  });

/** Form values: the reason is empty until one is picked. */
export type SuspendVendorInput = z.input<typeof suspendVendorSchema>;

export function toSuspendBody(
  input: SuspendVendorInput
): components['schemas']['SuspendVendorRequest'] {
  if (!isReason(input.reason)) throw new Error('The dialog was sent without a valid reason');
  return { reason: input.reason, note: input.note.trim() || null };
}
