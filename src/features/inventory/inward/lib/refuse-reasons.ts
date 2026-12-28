import type { RefuseReason } from '../../types';

export const REFUSE_LABELS: Record<RefuseReason, string> = {
  damaged: 'Damaged',
  wrong_product: 'Wrong product',
  short_date: 'Too close to its date',
  not_ordered: 'More than ordered',
  other: 'Other'
};

export const REFUSE_REASONS = Object.keys(REFUSE_LABELS) as RefuseReason[];
