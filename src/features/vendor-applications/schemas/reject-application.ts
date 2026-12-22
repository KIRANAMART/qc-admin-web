import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { REJECT_REASON_LABELS } from '../lib/labels';
import type { RejectReason } from '../types';

export const NOTE_MAX = 300;

const isReason = (value: string): value is RejectReason => value in REJECT_REASON_LABELS;

/** These reasons need a note for the other staff. */
export const needsNote = (reason: string) => reason === 'fake_document' || reason === 'other';

/** Same rules as the backend's RejectApplicationRequest. */
export const rejectApplicationSchema = z
  .object({
    reason: z.string().refine(isReason, 'Pick a reason'),
    note: z.string().trim().max(NOTE_MAX, `Use up to ${NOTE_MAX} letters`)
  })
  .refine((input) => !needsNote(input.reason) || input.note !== '', {
    path: ['note'],
    message: 'Write an internal note for this reason',
    // Also when another field is wrong, so both messages show at once.
    when: () => true
  });

/** Form values: the reason is empty until one is picked. */
export type RejectApplicationInput = z.input<typeof rejectApplicationSchema>;

export function toRejection(
  input: RejectApplicationInput
): Omit<components['schemas']['RejectApplicationRequest'], 'submit_count'> {
  if (!isReason(input.reason)) throw new Error('The dialog was sent without a valid reason');
  return { reason: input.reason, note: input.note.trim() || null };
}
