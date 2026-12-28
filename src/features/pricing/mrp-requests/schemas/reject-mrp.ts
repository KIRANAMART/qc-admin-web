import { z } from 'zod';
import type { MrpRejectBody, MrpRejectReason } from '../../types';

export const MESSAGE_MAX = 300;

export const REJECT_REASONS = {
  photo_not_readable: 'Photo is not readable',
  different_product: 'Different product or size',
  not_higher: 'Printed MRP is not higher',
  other: 'Other'
} satisfies Record<MrpRejectReason, string>;

const REASONS = Object.keys(REJECT_REASONS) as [MrpRejectReason, ...MrpRejectReason[]];

/** Same rules as the backend's RejectMrpRequestRequest: "Other" says nothing by itself. */
export const rejectMrpSchema = z
  .object({
    reason: z.enum(['', ...REASONS]).refine((reason) => reason !== '', 'Pick a reason'),
    message: z.string().trim().max(MESSAGE_MAX, `Use up to ${MESSAGE_MAX} letters`)
  })
  .refine(({ reason, message }) => reason !== 'other' || message !== '', {
    path: ['message'],
    message: 'Tell the vendor what is wrong',
    when: () => true
  });

export type RejectMrpInput = z.input<typeof rejectMrpSchema>;
export const emptyReject: RejectMrpInput = { reason: '', message: '' };

export function toRejectMrpBody({ reason, message }: RejectMrpInput): MrpRejectBody {
  if (reason === '') throw new Error('The form was sent without a reason');
  return { reason, message: message.trim() || null };
}
