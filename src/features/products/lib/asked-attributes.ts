import type { Attribute, AttributeOwner } from '@/features/catalog-masters/attributes/types';
import type { Category } from '@/features/catalog-masters/categories/types';
import { mainCategory } from './category-options';

/** What the form asks, worked out from the category (same rules as ProductContext in the backend). */
export interface Asked {
  product: Attribute[];
  packSize: Attribute[];
  food: boolean;
  medicine: boolean;
}

export function askedFor(attributes: Attribute[], categories: Category[], id: string): Asked {
  const main = mainCategory(categories, id);
  const food = main?.food ?? false;
  const isAsked = (attribute: Attribute) => {
    // The pack size itself has its own columns.
    if (attribute.status !== 'active' || attribute.type === 'measure') return false;
    switch (attribute.used_in) {
      case 'all_categories':
        return true;
      case 'food_only':
        return food;
      case 'main_categories':
        return attribute.categories.some((category) => category.id === main?.id);
    }
  };
  const of = (owner: AttributeOwner) =>
    attributes.filter((attribute) => attribute.belongs_to === owner && isAsked(attribute));
  return {
    product: of('product'),
    packSize: of('pack_size'),
    food,
    medicine: main?.product_group === 'basic_medicines'
  };
}
