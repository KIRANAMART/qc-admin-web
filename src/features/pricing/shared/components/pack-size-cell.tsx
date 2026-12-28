import { CatalogPicture } from '@/features/catalog-masters/shared/components/catalog-picture';
import { sizeName } from '../lib/pack-size';
import type { PackSize } from '../../types';

/** Picture, product and size. */
export function PackSizeCell({ packSize }: { packSize: PackSize }) {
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
  packSize: Pick<PackSize, 'product' | 'image'>;
  className?: string;
}) {
  return (
    <CatalogPicture image={image && { sizes: image }} name={product.name} className={className} />
  );
}
