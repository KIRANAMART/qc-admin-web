import Link from 'next/link';
import { PackSizeCell } from '@/features/pricing/shared/components/pack-size-cell';
import type { StockPackSize } from '../../types';
import { stockName } from '../lib/text';

/** Picture, product and size; with `href` the name opens it. */
export function ProductCell({
  packSize,
  href
}: {
  packSize: StockPackSize | null;
  href?: string | null;
}) {
  const cell = packSize ? (
    <PackSizeCell packSize={packSize} />
  ) : (
    <span className='text-muted-foreground'>Deleted product</span>
  );
  return href ? (
    <Link
      href={href}
      aria-label={`${stockName(packSize)}, movements`}
      className='block rounded-md hover:underline'
    >
      {cell}
    </Link>
  ) : (
    cell
  );
}
