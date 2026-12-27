export const PRODUCTS_PATH = '/dashboard/catalog/products';
export const NEW_PRODUCT_PATH = `${PRODUCTS_PATH}/new`;
export const IMPORT_PATH = '/dashboard/catalog/import';

/** Takes the number (PR-000482) or the id; links use the number. */
export const productHref = (id: string) => `${PRODUCTS_PATH}/${encodeURIComponent(id)}`;

/** `field` (backend name, e.g. tax_class_id) gets the focus when the form opens. */
export const editProductHref = (id: string, field?: string) =>
  `${productHref(id)}/edit${field ? `?field=${encodeURIComponent(field)}` : ''}`;

export const copyProductHref = (number: string) =>
  `${NEW_PRODUCT_PATH}?copy=${encodeURIComponent(number)}`;
