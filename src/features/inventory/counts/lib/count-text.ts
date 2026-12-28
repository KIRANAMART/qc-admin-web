import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { signedPaise } from '../../shared/lib/text';
import type { CountStatus, InventoryAbilities, StockCount } from '../../types';

export const COUNT_STATUSES = [
  'counting',
  'to_review',
  'finished',
  'rejected',
  'cancelled'
] as const satisfies CountStatus[];

export const COUNT_STATUS_LABELS: Record<CountStatus, string> = {
  counting: 'Counting',
  to_review: 'To review',
  finished: 'Finished',
  rejected: 'Rejected',
  cancelled: 'Cancelled'
};

/** "18 of 64" while somebody counts, else how many it has. */
export const sizeText = ({ status, counted, products }: StockCount) =>
  status === 'counting'
    ? `${counted.toLocaleString('en-IN')} of ${products.toLocaleString('en-IN')}`
    : products.toLocaleString('en-IN');

/** "46 left", "5 differences, −₹839.00". */
export function resultText({ status, products, counted, differences }: StockCount): string | null {
  if (status === 'counting') return `${(products - counted).toLocaleString('en-IN')} left`;
  if (status === 'cancelled' || !differences) return null;
  if (differences.products === 0) return 'No differences';
  const text = countOf(differences.products, 'difference');
  // The value is only what is known.
  return differences.without_value === differences.products
    ? text
    : `${text}, ${signedPaise(differences.extra_paise - differences.missing_paise)}`;
}

/** What the button in the list says. */
export function actionOf(
  { status }: Pick<StockCount, 'status'>,
  { canCount, canApproveCounts }: Pick<InventoryAbilities, 'canCount' | 'canApproveCounts'>
): 'Go on' | 'Review' | 'Open' {
  if (status === 'counting' && canCount) return 'Go on';
  return status === 'to_review' && canApproveCounts ? 'Review' : 'Open';
}

/** 20 -> "about 20 minutes", 600 -> "about 10 hours". */
export const durationText = (minutes: number) =>
  minutes < 90
    ? `about ${countOf(Math.max(1, minutes), 'minute')}`
    : `about ${countOf(Math.round(minutes / 60), 'hour')}`;
