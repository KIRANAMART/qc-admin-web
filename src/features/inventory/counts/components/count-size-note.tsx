import Link from 'next/link';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { countHref } from '../../shared/lib/paths';
import type { CountSize } from '../../types';
import { durationText } from '../lib/count-text';

/** How much work the choice is, or why it can't start now. */
export function CountSizeNote({ size }: { size: CountSize }) {
  const { products, minutes, overlap, open_counts: open, max_open_counts: most } = size;
  if (overlap) {
    return (
      <AuthBanner tone='error'>
        <p>
          <strong>{overlap.title} is being counted already</strong> by {overlap.started_by_name}.{' '}
          {countOf(overlap.products, 'product')} would be in both counts.{' '}
          <Link
            href={countHref(overlap.number)}
            className='font-medium underline underline-offset-4'
          >
            Open that count
          </Link>
        </p>
      </AuthBanner>
    );
  }
  if (open >= most) {
    return (
      <AuthBanner tone='error'>
        This store has {open} open counts already. Finish or cancel one of them first.
      </AuthBanner>
    );
  }
  return (
    <p role='status' className='text-muted-foreground text-sm'>
      {products === 0
        ? 'The store keeps no product of this choice.'
        : `${countOf(products, 'pack size')}, ${durationText(minutes)} for one person`}
    </p>
  );
}
