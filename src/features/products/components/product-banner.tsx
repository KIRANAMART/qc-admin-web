import { Fragment } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { findBrandHref } from '@/features/catalog-masters/brands/lib/paths';
import { CATEGORIES_PATH } from '@/features/catalog-masters/categories/lib/paths';
import { missingParts } from '../lib/format';
import { editProductHref } from '../lib/paths';
import type { Product, ProductAbilities } from '../types';
import { TextLink } from './text-link';

/** Why customers don't see this product, with the way to fix it. Nothing when they do. */
export function ProductBanner({
  product,
  abilities: { canEdit, canViewBrands, canViewCategories }
}: {
  product: Product;
  abilities: ProductAbilities;
}) {
  const { status, number, brand } = product;
  if (status === 'draft') {
    const parts = missingParts(product.missing);
    return (
      <AuthBanner tone={parts.length > 0 ? 'warning' : 'info'}>
        <p>
          {parts.length === 0 ? (
            <>
              <strong>Ready to sell.</strong> Make it active to put it on sale.
            </>
          ) : (
            <>
              <strong>Not ready to sell.</strong> Still missing:{' '}
              {parts.map(({ name, field }, index) => (
                <Fragment key={name}>
                  {index > 0 && ', '}
                  <TextLink href={editProductHref(number, field)} allowed={canEdit}>
                    {name}
                  </TextLink>
                </Fragment>
              ))}
              .
            </>
          )}
        </p>
      </AuthBanner>
    );
  }
  if (status === 'hidden') {
    const by = product.status_changed_by ? ` by ${product.status_changed_by}` : '';
    return (
      <AuthBanner tone='warning'>
        <p>
          <strong>Customers don&apos;t see it.</strong> Hidden{by} on{' '}
          {formatWhen(product.status_changed_at)}.
        </p>
      </AuthBanner>
    );
  }
  if (product.hidden_because === 'brand' && brand) {
    return (
      <AuthBanner tone='warning'>
        <p>
          <strong>Customers don&apos;t see it</strong>, because the brand {brand.name} is hidden.{' '}
          {canViewBrands && <TextLink href={findBrandHref(brand.name)}>Open brand</TextLink>}
        </p>
      </AuthBanner>
    );
  }
  if (product.hidden_because === 'category') {
    return (
      <AuthBanner tone='warning'>
        <p>
          <strong>Customers don&apos;t see it</strong>, because its category is hidden.{' '}
          {canViewCategories && <TextLink href={CATEGORIES_PATH}>Open categories</TextLink>}
        </p>
      </AuthBanner>
    );
  }
  return null;
}
