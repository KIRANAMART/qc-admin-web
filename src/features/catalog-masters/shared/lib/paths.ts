import { AUDIT_PATH } from '@/features/staff-users/lib/paths';

const PRODUCTS_PATH = '/dashboard/catalog/products';

/** The products list filtered by one catalog master (the list itself is KAN-375). */
export const productsHref = (filter: 'category' | 'brand' | 'tax_class', id: string) =>
  `${PRODUCTS_PATH}?${filter}=${encodeURIComponent(id)}`;

/** Audit log filtered to this record; 30 days, because masters change rarely. */
export const historyHref = (id: string) =>
  `${AUDIT_PATH}?range=30d&record=${encodeURIComponent(id)}`;
