import type { Choice } from '@/features/catalog-masters/shared/components/choice-cards-field';
import type { ImportMode } from '../types';

export const MODES: Choice<ImportMode>[] = [
  {
    value: 'add_new',
    title: 'Add new products only',
    hint: 'Products that already exist are left out'
  },
  {
    value: 'add_and_change',
    title: 'Add and change products',
    hint: 'Rows with a product number or SKU change that product. An empty cell changes nothing'
  }
];
