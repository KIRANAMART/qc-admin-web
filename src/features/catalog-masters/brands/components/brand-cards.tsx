import Link from 'next/link';
import type { ReactNode } from 'react';
import { CatalogPicture } from '../../shared/components/catalog-picture';
import { CatalogStatusBadge } from '../../shared/components/catalog-status-badge';
import { SkeletonCards } from '../../shared/components/list-skeletons';
import { MasterCard } from '../../shared/components/master-card';
import { productsCount } from '../../shared/lib/format';
import { editBrandHref } from '../lib/paths';
import { priceRuleLabel } from '../lib/price-rule';
import type { Brand } from '../types';

/** CAT-W1.2 below 768 px: one card per brand. */
export function BrandCards({
  brands,
  loading,
  canEdit,
  menu
}: {
  brands: Brand[];
  loading: boolean;
  canEdit: boolean;
  menu: (brand: Brand) => ReactNode;
}) {
  if (loading) return <SkeletonCards label='Loading brands' />;
  return (
    <ul aria-label='Brands' className='flex flex-col gap-2'>
      {brands.map((brand) => {
        const title = (
          <>
            <CatalogPicture image={brand.image} name={brand.name} />
            {brand.name}
          </>
        );
        return (
          <MasterCard
            key={brand.id}
            title={
              canEdit ? (
                <Link href={editBrandHref(brand.id)} className='flex min-h-9 items-center gap-2'>
                  {title}
                </Link>
              ) : (
                <span className='flex items-center gap-2'>{title}</span>
              )
            }
            aside={brand.status === 'hidden' && <CatalogStatusBadge status='hidden' />}
            menu={menu(brand)}
            lines={[
              productsCount(brand.products) + (brand.registered ? ' · Registered brand' : ''),
              priceRuleLabel(brand)
            ]}
          />
        );
      })}
    </ul>
  );
}
