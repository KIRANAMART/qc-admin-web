import { z } from 'zod';
import { REJECT_REASON_LABELS } from '../lib/labels';
import type { RejectBody, RejectReason } from '../types';

export const MESSAGE_MAX = 300;

const isReason = (value: string): value is RejectReason => value in REJECT_REASON_LABELS;

/** "Other" says nothing by itself. */
export const needsMessage = (reason: string) => reason === 'other';

/** Same rules as the backend's RejectProductRequestRequest. */
export const rejectRequestSchema = z
  .object({
    reason: z.string().refine(isReason, 'Pick a reason'),
    message: z.string().trim().max(MESSAGE_MAX, `Use up to ${MESSAGE_MAX} letters`)
  })
  .refine((input) => !needsMessage(input.reason) || input.message !== '', {
    path: ['message'],
    message: 'Tell the vendor what is wrong',
    // Also when another field is wrong, so both messages show at once.
    when: () => true
  });

/** Form values: the reason is empty until one is picked. */
export type RejectRequestInput = z.input<typeof rejectRequestSchema>;

export function toRejectBody(input: RejectRequestInput): RejectBody {
  if (!isReason(input.reason)) throw new Error('The dialog was sent without a valid reason');
  return { reason: input.reason, message: input.message.trim() || null };
}
