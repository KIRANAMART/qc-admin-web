import type { PickerOption } from '@/components/search-picker';
import type { Category } from '@/features/catalog-masters/categories/types';

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/** Every typed word is somewhere in the branch: "milk toned" finds Dairy › Milk › Toned milk. */
function matches({ path }: Category, search: string): boolean {
  const text = path.join(' ').toLowerCase();
  return words(search).every((word) => text.includes(word));
}

/** Products sit only at the end of a branch, on level 2 or 3. */
export const holdsProducts = ({ level, sub_categories: below }: Category) =>
  level > 1 && below === 0;

export const categoryPath = ({ path }: Pick<Category, 'path'>) => path.join(' › ');

export function categoryOptions(
  categories: Category[],
  search: string,
  { onlyEnds = false }: { onlyEnds?: boolean } = {}
): PickerOption[] {
  return categories
    .filter((category) => (!onlyEnds || holdsProducts(category)) && matches(category, search))
    .map((category) => ({
      value: category.id,
      label: category.name,
      hint: [category.path.slice(0, -1).join(' › '), category.visible ? '' : 'Hidden for customers']
        .filter(Boolean)
        .join(' · ')
    }));
}

/** The main category of a branch; it decides what is asked for a product. */
export function mainCategory(categories: Category[], id: string): Category | undefined {
  let category = categories.find((one) => one.id === id);
  while (category?.parent_id) {
    const parentId: string = category.parent_id;
    category = categories.find((one) => one.id === parentId);
  }
  return category;
}
