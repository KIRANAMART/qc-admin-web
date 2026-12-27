import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { CATALOG_STATUSES } from '../../shared/lib/format';
import { catalogName } from '../../shared/lib/name-rule';
import type { CatalogImage, CatalogStatus } from '../../shared/types';
import { MAIN } from '../lib/tree';
import type { Category, ProductGroup } from '../types';

export const PRODUCT_GROUPS = [
  'grocery',
  'fruits_vegetables',
  'dairy',
  'frozen',
  'basic_medicines'
] as const satisfies readonly ProductGroup[];

/** CAT-W1.1 add / edit category, one schema for both (same rules as the backend). */
export const categorySchema = z
  .object({
    name: catalogName(60),
    parentId: z.string().min(1, 'Pick a parent category, or none'),
    productGroup: z.enum(PRODUCT_GROUPS).optional(),
    food: z.boolean(),
    slug: z
      .string()
      .trim()
      .min(2, 'Use 2 to 80 letters')
      .max(80, 'Use 2 to 80 letters')
      .refine((slug) => slug.length < 2 || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), {
        message: 'Use small letters, numbers and single hyphens'
      }),
    status: z.enum(CATALOG_STATUSES),
    image: z.custom<CatalogImage | null>()
  })
  .refine((input) => input.parentId !== MAIN || input.productGroup !== undefined, {
    path: ['productGroup'],
    message: 'Pick a product group',
    // Also while other fields are wrong, so all messages come at once.
    when: () => true
  });

export interface CategoryInput {
  name: string;
  /** MAIN or the id of the parent. */
  parentId: string;
  /** Main categories only; everything below follows. */
  productGroup?: ProductGroup;
  food: boolean;
  slug: string;
  status: CatalogStatus;
  image: CatalogImage | null;
}

export const emptyCategory = (parentId: string = MAIN): CategoryInput => ({
  name: '',
  parentId,
  productGroup: undefined,
  food: true,
  slug: '',
  status: 'active',
  image: null
});

export const categoryToInput = (category: Category): CategoryInput => ({
  name: category.name,
  parentId: category.parent_id ?? MAIN,
  productGroup: category.product_group ?? undefined,
  food: category.food,
  slug: category.slug,
  status: category.status,
  image: category.image
});

/** The fields create and update share. */
export function toCategoryBody(
  input: CategoryInput
): Omit<components['schemas']['CreateCategoryRequest'], 'slug'> {
  const shared = {
    name: input.name.trim(),
    status: input.status,
    image_id: input.image?.id ?? null
  };
  // A sub-category follows its main category, so the API refuses these two fields there.
  if (input.parentId !== MAIN) return { ...shared, parent_id: input.parentId };
  return {
    ...shared,
    parent_id: null,
    product_group: input.productGroup,
    food: input.food && input.productGroup !== 'basic_medicines'
  };
}

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELDS: Partial<Record<string, keyof CategoryInput>> = {
  name: 'name',
  parent_id: 'parentId',
  product_group: 'productGroup',
  food: 'food',
  slug: 'slug',
  status: 'status',
  image_id: 'image'
};
