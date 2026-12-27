export const PRODUCTS_PATH = '/dashboard/catalog/products';
export const NEW_PRODUCT_PATH = `${PRODUCTS_PATH}/new`;
export const IMPORT_PATH = '/dashboard/catalog/import';

/** The products list with only what one import saved. */
export const importedProductsHref = (importId: string) =>
  `${PRODUCTS_PATH}?import=${encodeURIComponent(importId)}`;

/** "Import or export" of the products list: a filtered list opens the export of just that. */
export function exportHref({
  category,
  brand,
  status
}: Record<'category' | 'brand' | 'status', string | null>) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries({ category, brand, status }))
    if (value) query.set(name, value);
  return query.size === 0 ? IMPORT_PATH : `${IMPORT_PATH}?panel=export&${query}`;
}

/** Takes the number (PR-000482) or the id; links use the number. */
export const productHref = (id: string) => `${PRODUCTS_PATH}/${encodeURIComponent(id)}`;

/** `field` (backend name, e.g. tax_class_id) gets the focus when the form opens. */
export const editProductHref = (id: string, field?: string) =>
  `${productHref(id)}/edit${field ? `?field=${encodeURIComponent(field)}` : ''}`;

export const copyProductHref = (number: string) =>
  `${NEW_PRODUCT_PATH}?copy=${encodeURIComponent(number)}`;
