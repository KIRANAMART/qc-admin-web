import { countOf, productsCount } from '../../shared/lib/format';
import type { Category } from '../types';

export const subCategoriesCount = (n: number) => countOf(n, 'sub-category', 'sub-categories');

const and = (parts: string[]) => parts.join(' and ');

/** "3 sub-categories and 38 products"; empty when nothing is inside. */
export const insideText = (category: Pick<Category, 'sub_categories' | 'products'>) =>
  and([
    ...(category.sub_categories > 0 ? [subCategoriesCount(category.sub_categories)] : []),
    ...(category.products > 0 ? [productsCount(category.products)] : [])
  ]);

/** Asked before hiding a category with products inside. */
export function hideText(category: Pick<Category, 'sub_categories' | 'products'>): string {
  const what =
    category.sub_categories > 0
      ? `this category, the ${subCategoriesCount(category.sub_categories)} below it and ${productsCount(category.products)}`
      : `this category and its ${productsCount(category.products)}`;
  return `Customers stop seeing ${what}. Orders already placed are not changed. You can show it again at any time.`;
}

/** "Fruits & Vegetables" -> "fruits-vegetables". Accents are dropped, so the address stays plain. */
export const toSlug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’.]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '');
