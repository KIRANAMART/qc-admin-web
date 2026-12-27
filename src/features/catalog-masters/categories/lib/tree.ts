import type { Category } from '../types';

export const MAX_LEVELS = 3;

export interface CategoryNode {
  category: Category;
  children: CategoryNode[];
}

/** Categories directly under one parent (null = the main ones), in shop order. */
export const childrenOf = (list: Category[], parentId: string | null) =>
  list.filter((category) => category.parent_id === parentId);

/** The API sends a flat list in display order; the screen needs the branches. */
export function buildTree(list: Category[]): CategoryNode[] {
  const byParent = new Map<string | null, Category[]>();
  for (const category of list) {
    const siblings = byParent.get(category.parent_id);
    if (siblings) siblings.push(category);
    else byParent.set(category.parent_id, [category]);
  }
  const branch = (parentId: string | null): CategoryNode[] =>
    (byParent.get(parentId) ?? []).map((category) => ({
      category,
      children: branch(category.id)
    }));
  return branch(null);
}

/** Everything below a category. */
export function below(list: Category[], id: string): Category[] {
  return childrenOf(list, id).flatMap((child) => [child, ...below(list, child.id)]);
}

/** Products sit only at the end of a branch, so without sub-categories they are its own. */
export const holdsProducts = (category: Category) =>
  category.sub_categories === 0 && category.products > 0;

export const canHaveChildren = (category: Category) =>
  category.level < MAX_LEVELS && !holdsProducts(category);

export const matches = (category: Pick<Category, 'name'>, search: string) =>
  category.name.toLowerCase().includes(search.trim().toLowerCase());

/** Only the branches with a match; the parents of a match stay, so its place is clear. */
export function searchTree(tree: CategoryNode[], search: string): CategoryNode[] {
  return tree.flatMap((node) => {
    const children = searchTree(node.children, search);
    return children.length > 0 || matches(node.category, search) ? [{ ...node, children }] : [];
  });
}

/** The flat list with one branch in a new order. `ids` are all categories under one parent. */
export function reordered(list: Category[], ids: string[]): Category[] {
  const byId = new Map(list.map((category) => [category.id, category]));
  const next = ids.values();
  return list.map((category) =>
    ids.includes(category.id) ? (byId.get(next.next().value ?? '') ?? category) : category
  );
}

export interface ParentOption {
  value: string;
  label: string;
  disabled: boolean;
}

/** The value of "None, main category" in the parent list. */
export const MAIN = 'main';

/**
 * Choices for the parent of a category. Places where it can't go stay in the list with the reason,
 * so nobody wonders where a category went. `saved` is the category being edited.
 */
export function parentOptions(list: Category[], saved?: Category): ParentOption[] {
  const branch = saved ? below(list, saved.id) : [];
  /** Levels the category and everything below it need. */
  const height = saved
    ? Math.max(saved.level, ...branch.map(({ level }) => level)) - saved.level + 1
    : 1;
  const inside = new Set([saved?.id, ...branch.map(({ id }) => id)]);

  const options = list.flatMap((category): ParentOption[] => {
    if (inside.has(category.id) || category.level >= MAX_LEVELS) return [];
    const current = category.id === saved?.parent_id;
    const reason = current
      ? null
      : holdsProducts(category)
        ? 'holds products'
        : category.level + height > MAX_LEVELS
          ? 'too deep'
          : null;
    const path = category.path.join(' / ');
    return [
      {
        value: category.id,
        label: reason ? `${path} (${reason})` : path,
        disabled: reason !== null
      }
    ];
  });
  return [{ value: MAIN, label: 'None, main category', disabled: false }, ...options];
}
