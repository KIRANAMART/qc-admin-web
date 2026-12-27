import Link from 'next/link';
import { productsCount } from '../lib/format';

/** The number of products of a record; opens the products list with this filter. */
export function ProductsLink({
  name,
  count,
  href
}: {
  name: string;
  count: number;
  /** Null: the admin may not see products. */
  href: string | null;
}) {
  const text = count.toLocaleString('en-IN');
  if (!href || count === 0) return text;
  return (
    <Link
      href={href}
      aria-label={`${name}: ${productsCount(count)}`}
      className='underline underline-offset-4'
    >
      {text}
    </Link>
  );
}
