import { AUDIT_PATH } from '@/features/staff-users/lib/paths';

export const STORES_PATH = '/dashboard/stores';
export const NEW_STORE_PATH = `${STORES_PATH}/new`;

export const storeHref = (id: string) => `${STORES_PATH}/${encodeURIComponent(id)}`;
export const editStoreHref = (id: string) => `${storeHref(id)}/edit`;
/** Fills [id] in a route of the module registry. */
export const storeTabHref = (path: string, id: string) =>
  path.replace('[id]', encodeURIComponent(id));
/** Audit log filtered to this store, last 30 days. */
export const storeHistoryHref = (id: string) =>
  `${AUDIT_PATH}?range=30d&record=${encodeURIComponent(id)}`;
