import { z } from 'zod';
import { REASON_MAX } from '../../shared/schemas/reject';

export const CLOSE_REASONS = ['no_more', 'not_needed', 'other'] as const;
export type CloseReason = (typeof CLOSE_REASONS)[number];

export const CLOSE_LABELS: Record<CloseReason, string> = {
  no_more: 'Supplier has no more',
  not_needed: "We don't need them any more",
  other: 'Other'
};

export const closeSchema = z
  .object({ reason: z.enum(CLOSE_REASONS), other: z.string().max(REASON_MAX) })
  .refine(({ reason, other }) => reason !== 'other' || other.trim().length >= 5, {
    path: ['other'],
    message: 'Write a reason, at least 5 letters'
  });

export type CloseInput = z.infer<typeof closeSchema>;

/** The backend keeps one text. */
export const closeText = ({ reason, other }: CloseInput) =>
  reason === 'other' ? other.trim() : CLOSE_LABELS[reason];
