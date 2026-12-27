import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { LABEL_ROLES } from '../lib/format';
import type { Product } from '../types';
import { MissingBadge } from './missing-badge';

/** As printed on the pack. Loose items have no label. */
export function ProductLabelCard({
  product: { label, sold_as: soldAs, category }
}: {
  product: Product;
}) {
  if (soldAs === 'loose') return null;
  const rows: [string, string | null, needed: boolean][] = [
    [LABEL_ROLES[label.role ?? 'manufacturer'], label.maker, true],
    ['Care', label.care, true],
    ['Importer', label.importer, false],
    ['FSSAI', label.fssai, category.food],
    ['Ingredients', label.ingredients, category.food],
    ['Nutrition', label.nutrition, false]
  ];
  return (
    <InfoCard title='Label details'>
      <InfoList
        rows={rows
          .filter(([, text, needed]) => text || needed)
          .map(([name, text]) => [
            name,
            text ? <span className='whitespace-pre-line'>{text}</span> : <MissingBadge />
          ])}
      />
    </InfoCard>
  );
}
