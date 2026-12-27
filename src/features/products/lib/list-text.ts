import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { ProductListItem } from '../types';
import { hiddenBecauseText, missingText } from './format';
import { formatPaise } from './money';

export const packSizesText = ({ pack_sizes: count }: ProductListItem) =>
  count === 0 ? 'None yet' : countOf(count, 'size');

/** "MRP from ₹28.00": the lowest one. Selling prices differ per store and vendor (KAN-83). */
export function mrpText({
  pack_sizes: count,
  from_mrp_paise: mrp
}: ProductListItem): string | null {
  if (count === 0) return null;
  if (mrp === null) return 'No MRP yet';
  return `MRP ${count > 1 ? 'from ' : ''}${formatPaise(mrp)}`;
}

/** The quiet line under a status: what a draft needs, or why an active product is not seen. */
export const statusText = (product: ProductListItem) =>
  product.status === 'draft' ? missingText(product.missing) : hiddenBecauseText(product);
