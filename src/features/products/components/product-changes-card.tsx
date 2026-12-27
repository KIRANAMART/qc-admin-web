import { formatWhen } from '@/features/audit-log/lib/format';
import { historyHref } from '@/features/catalog-masters/shared/lib/paths';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import type { Product, ProductAbilities } from '../types';
import { TextLink } from './text-link';

const by = (at: string, name: string | null) =>
  name ? `${formatWhen(at)}, by ${name}` : formatWhen(at);

export function ProductChangesCard({
  product,
  abilities: { canViewHistory }
}: {
  product: Product;
  abilities: ProductAbilities;
}) {
  return (
    <InfoCard title='Changes'>
      <div className='flex flex-col gap-3'>
        <InfoList
          rows={[
            ['Updated', by(product.updated_at, product.updated_by)],
            ['Added', by(product.created_at, product.created_by)]
          ]}
        />
        {canViewHistory && (
          <span className='text-sm'>
            <TextLink href={historyHref(product.id)}>View change history</TextLink>
          </span>
        )}
      </div>
    </InfoCard>
  );
}
