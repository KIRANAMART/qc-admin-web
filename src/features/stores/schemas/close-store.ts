import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { REASON_LABELS } from '../lib/format';
import type { StoreCloseReason } from '../types';

export const NOTE_MAX = 200;

const isReason = (value: string): value is StoreCloseReason => value in REASON_LABELS;

export const REASON_OPTIONS = Object.entries(REASON_LABELS).map(([value, label]) => ({
  value,
  label
}));

/** Close dialog: a reason, and a note when the reason is Other. */
export const closeStoreSchema = z
  .object({
    reason: z.string().refine(isReason, 'Pick a reason'),
    note: z.string().trim().max(NOTE_MAX, `Use up to ${NOTE_MAX} letters`)
  })
  .refine((input) => input.reason !== 'other' || input.note !== '', {
    path: ['note'],
    message: 'Write a short note when the reason is Other'
  });

/** Form values: the reason is empty until one is picked. */
export type CloseStoreInput = z.input<typeof closeStoreSchema>;

export function toCloseBody(input: CloseStoreInput): components['schemas']['CloseStoreRequest'] {
  if (!isReason(input.reason)) throw new Error('The dialog was sent without a valid reason');
  return { reason: input.reason, note: input.note.trim() || null };
}
