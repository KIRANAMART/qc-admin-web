import type { AdjustmentReason } from '../../types';

export const REASONS = [
  'damaged',
  'expired',
  'missing',
  'found',
  'correction'
] as const satisfies AdjustmentReason[];

export const REASON_LABELS: Record<AdjustmentReason, string> = {
  damaged: 'Damaged',
  expired: 'Expired',
  missing: 'Missing',
  found: 'Found',
  correction: 'Correction'
};

/** What each one does, so nobody has to type a minus. */
export const REASON_HINTS: Record<AdjustmentReason, string> = {
  damaged: 'Takes out',
  expired: 'Takes out',
  missing: 'Stolen or lost, takes out',
  found: 'Adds',
  correction: 'A typing mistake, adds or takes out'
};
