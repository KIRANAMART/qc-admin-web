export const CATEGORIES_PATH = '/dashboard/catalog/categories';
export const NEW_CATEGORY_PATH = `${CATEGORIES_PATH}/new`;

export const newSubCategoryHref = (parentId: string) =>
  `${NEW_CATEGORY_PATH}?parent=${encodeURIComponent(parentId)}`;
export const editCategoryHref = (id: string) => `${CATEGORIES_PATH}/${encodeURIComponent(id)}/edit`;
