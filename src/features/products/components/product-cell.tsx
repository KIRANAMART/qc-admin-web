import Link from 'next/link';
import { CatalogPicture } from '@/features/catalog-masters/shared/components/catalog-picture';
import { brandName } from '../lib/format';
import { productHref } from '../lib/paths';
import type { ProductListItem } from '../types';

/** Picture, name and brand. After a search by SKU or barcode also the pack size that has it. */
export function ProductCell({ product }: { product: ProductListItem }) {
  const { number, name, image, matched_pack_size: match } = product;
  return (
    <div className='flex items-center gap-2.5'>
      <CatalogPicture image={image} name={name} className='size-10' />
      <div className='flex min-w-0 flex-col'>
        <Link
          href={productHref(number)}
          className='text-primary font-medium break-words whitespace-normal hover:underline'
        >
          {name}
        </Link>
        <span className='text-muted-foreground text-xs'>{brandName(product)}</span>
        {match && <span className='text-xs font-medium'>Found by the code of {match}</span>}
      </div>
    </div>
  );
}
