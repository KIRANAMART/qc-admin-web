import { CatalogPicture } from '@/features/catalog-masters/shared/components/catalog-picture';
import { sizeName } from '../lib/pack-size';
import type { PackSize } from '../../types';

/** What a cell shows; prices and stock each have their own kind of pack size. */
type ShownSize = Pick<PackSize, 'label' | 'detail' | 'active' | 'image'> & {
  product: Pick<PackSize['product'], 'name'>;
};

/** Picture, product and size. */
export function PackSizeCell({ packSize }: { packSize: ShownSize }) {
  const { product, image, active } = packSize;
  return (
    <div className='flex items-center gap-2.5'>
      <PackSizePicture packSize={{ product, image }} className='size-10' />
      <div className='flex min-w-0 flex-col'>
        <span className='font-medium break-words whitespace-normal'>{product.name}</span>
        <span className='text-muted-foreground text-xs'>
          {sizeName(packSize)}
          {!active && ', hidden'}
        </span>
      </div>
    </div>
  );
}

export function PackSizePicture({
  packSize: { product, image },
  className
}: {
  packSize: Pick<ShownSize, 'product' | 'image'>;
  className?: string;
}) {
  return (
    <CatalogPicture image={image && { sizes: image }} name={product.name} className={className} />
  );
}
