import Link from 'next/link';
import { editBrandHref } from '@/features/catalog-masters/brands/lib/paths';
import { editCategoryHref } from '@/features/catalog-masters/categories/lib/paths';
import { productHref } from '@/features/products/lib/paths';
import { placeText } from '../lib/format';
import type { MediaImageDetail } from '../types';

type Use = MediaImageDetail['used_by'][number];

const hrefOf = ({ type, id, number }: Use) => {
  if (type === 'product') return productHref(number ?? id);
  return type === 'brand' ? editBrandHref(id) : editCategoryHref(id);
};

/** Every product, brand and category that shows a picture. */
export function UsedByList({ uses }: { uses: Use[] }) {
  if (uses.length === 0) {
    return (
      <p className='text-muted-foreground text-sm'>
        Nothing. Add it in a product form, or delete it.
      </p>
    );
  }
  return (
    <ul className='flex flex-col gap-2 text-sm'>
      {uses.map((use) => (
        <li key={`${use.type}-${use.id}-${use.position}`} className='flex flex-col'>
          <Link href={hrefOf(use)} className='text-primary self-start font-medium hover:underline'>
            {use.name}
          </Link>
          <span className='text-muted-foreground text-xs'>{placeText(use)}</span>
        </li>
      ))}
    </ul>
  );
}
