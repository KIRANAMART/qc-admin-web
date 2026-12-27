import { useAttributeList } from '@/features/catalog-masters/attributes/api/use-attribute-list';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import { useCategoryList } from '@/features/catalog-masters/categories/api/use-category-list';
import type { Category } from '@/features/catalog-masters/categories/types';

export interface FormMasters {
  categories: Category[];
  attributes: Attribute[];
}

/** The form can't ask anything before it knows the categories and attributes. */
export function useFormMasters() {
  const categories = useCategoryList();
  const attributes = useAttributeList();
  const masters: FormMasters | null =
    categories.data && attributes.data
      ? { categories: categories.data.data, attributes: attributes.data }
      : null;
  return {
    masters,
    error: masters ? null : (categories.error ?? attributes.error),
    retry: () => {
      if (!categories.data) void categories.refetch();
      if (!attributes.data) void attributes.refetch();
    }
  };
}
