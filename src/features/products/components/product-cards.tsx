import type { ReactNode } from 'react';
import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { MasterCard } from '@/features/catalog-masters/shared/components/master-card';
import { categoryParts } from '../lib/format';
import { mrpText, packSizesText, statusText } from '../lib/list-text';
import type { ProductListItem } from '../types';
import { ProductCell } from './product-cell';
import { ProductStatusBadge } from './product-status-badge';

/** CAT-W2.1 below 768 px: one card per product. */
export function ProductCards({
  products,
  loading,
  menu
}: {
  products: ProductListItem[];
  loading: boolean;
  menu: (product: ProductListItem) => ReactNode;
}) {
  if (loading) return <SkeletonCards label='Loading products' />;
  return (
    <ul aria-label='Products' className='flex flex-col gap-2'>
      {products.map((product) => (
        <MasterCard
          key={product.id}
          title={<ProductCell product={product} />}
          aside={product.status !== 'active' && <ProductStatusBadge status={product.status} />}
          menu={menu(product)}
          lines={[
            categoryParts(product.category.path).name,
            [packSizesText(product), mrpText(product)].filter(Boolean).join(' · '),
            statusText(product)
          ].filter((line) => line !== null)}
        />
      ))}
    </ul>
  );
}
