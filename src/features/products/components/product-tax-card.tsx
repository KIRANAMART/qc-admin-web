import { formatHsn } from '@/features/catalog-masters/tax-classes/lib/hsn';
import { taxClassHref } from '@/features/catalog-masters/tax-classes/lib/url-state';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import type { Product, ProductAbilities } from '../types';
import { MissingBadge } from './missing-badge';
import { TextLink } from './text-link';

export function ProductTaxCard({
  product: { tax_class: tax },
  abilities: { canViewTax }
}: {
  product: Product;
  abilities: ProductAbilities;
}) {
  return (
    <InfoCard title='Tax'>
      <InfoList
        rows={
          tax
            ? [
                [
                  'Tax class',
                  <TextLink key='tax' href={taxClassHref(tax.id)} allowed={canViewTax}>
                    {tax.name}
                  </TextLink>
                ],
                ['HSN', formatHsn(tax.hsn_code)],
                ['GST', `${tax.gst_rate}%, in the price`]
              ]
            : [['Tax class', <MissingBadge key='tax' />]]
        }
      />
    </InfoCard>
  );
}
