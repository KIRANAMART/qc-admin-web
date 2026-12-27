import type { ReactNode } from 'react';
import { formatWhen } from '@/features/audit-log/lib/format';
import { findBrandHref } from '@/features/catalog-masters/brands/lib/paths';
import { productsHref } from '@/features/catalog-masters/shared/lib/paths';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { brandName, categoryParts } from '../lib/format';
import type { Product, ProductAbilities } from '../types';
import { MissingBadge } from './missing-badge';
import { TextLink } from './text-link';

/** Description, where it belongs, and every attribute with an answer. */
export function ProductDetailsCard({
  product,
  abilities: { canViewBrands }
}: {
  product: Product;
  abilities: ProductAbilities;
}) {
  const { brand, category, description, sold_as: soldAs } = product;
  const { name, above } = categoryParts(category.path);
  return (
    <InfoCard title='Details'>
      <div className='flex flex-col gap-3'>
        {description && <p className='text-sm whitespace-pre-line'>{description}</p>}
        <InfoList
          rows={[
            [
              'Brand',
              brand ? (
                <TextLink href={findBrandHref(brand.name)} allowed={canViewBrands}>
                  {brand.name}
                </TextLink>
              ) : product.unbranded ? (
                brandName(product)
              ) : (
                <MissingBadge />
              )
            ],
            [
              'Category',
              <>
                {above && `${above} › `}
                <TextLink href={productsHref('category', category.id)}>{name}</TextLink>
              </>
            ],
            ['Sold as', soldAs === 'loose' ? 'Loose' : 'Packed'],
            ...product.attributes.map(({ name: label, display }): [string, string] => [
              label,
              display
            ]),
            ...(category.medicine
              ? [
                  [
                    'Prescription',
                    product.no_prescription_needed ? prescription(product) : <MissingBadge />
                  ] as [string, ReactNode]
                ]
              : [])
          ]}
        />
      </div>
    </InfoCard>
  );
}

function prescription({ no_prescription_at: at, no_prescription_by: by }: Product): string {
  const checked = [at && formatWhen(at), by && `by ${by}`].filter(Boolean).join(', ');
  return checked ? `Not needed, checked ${checked}` : 'Not needed';
}
