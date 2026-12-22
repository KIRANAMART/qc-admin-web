import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { CHANGE_ITEM_LABELS, CHANGE_REASON_LABELS } from '../lib/labels';
import type { ChangeItem, ChangeReason } from '../types';

export const MESSAGE_MAX = 300;

const isItem = (value: string): value is ChangeItem => value in CHANGE_ITEM_LABELS;
const isReason = (value: string): value is ChangeReason => value in CHANGE_REASON_LABELS;

/** One thing the vendor must fix. Other needs a message, same as in the backend. */
const changeSchema = z
  .object({
    item: z.string().refine(isItem, 'Pick what the vendor must change'),
    reason: z.string().refine(isReason, 'Pick a reason'),
    message: z.string().trim().max(MESSAGE_MAX, `Use up to ${MESSAGE_MAX} letters`)
  })
  .refine((change) => change.reason !== 'other' || change.message !== '', {
    path: ['message'],
    message: 'Write a message when the reason is Other',
    when: () => true
  });

export const requestChangesSchema = z.object({
  changes: z.array(changeSchema).min(1, 'Pick at least one thing the vendor must change')
});

/** Form values: item and reason are empty until one is picked. */
export type RequestChangesInput = z.input<typeof requestChangesSchema>;
export type ChangeInput = RequestChangesInput['changes'][number];

export const emptyChange = (item = ''): ChangeInput => ({ item, reason: '', message: '' });

export function toRequestedChanges(
  input: RequestChangesInput
): components['schemas']['RequestChangesRequest']['changes'] {
  return input.changes.map(({ item, reason, message }) => {
    if (!isItem(item) || !isReason(reason)) {
      throw new Error('The dialog was sent without a valid item or reason');
    }
    return { item, reason, message: message.trim() || null };
  });
}
