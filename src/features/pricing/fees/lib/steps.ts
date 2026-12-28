import { formatPaise } from '@/features/products/lib/money';
import { readWholeRupees } from '../../shared/schemas/rupees';
import type { DeliveryInput } from '../schemas/delivery-fees';

/** "For orders up to ₹98.99", next to a step whose end is known. */
export function stepReach({ steps, freeFrom }: DeliveryInput, i: number): string | null {
  const from = readWholeRupees(steps[i]?.from ?? '');
  if (from === null) return null;
  const end = steps[i + 1]?.from ?? freeFrom;
  if (i === steps.length - 1 && end.trim() === '') {
    return i === 0 ? 'For all orders' : 'For all bigger orders';
  }
  const next = readWholeRupees(end);
  return next === null || next <= from ? null : `For orders up to ${formatPaise(next - 1)}`;
}
