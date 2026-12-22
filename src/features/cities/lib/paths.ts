import { AUDIT_PATH } from '@/features/staff-users/lib/paths';

export const CITIES_PATH = '/dashboard/stores/cities';
export const NEW_CITY_PATH = `${CITIES_PATH}/new`;

export const editCityHref = (id: string) => `${CITIES_PATH}/${encodeURIComponent(id)}/edit`;
/** Dark stores filtered by this city. */
export const cityStoresHref = (id: string) => `/dashboard/stores?city=${encodeURIComponent(id)}`;
/** Audit log filtered to this city; 30 days, because cities change rarely. */
export const cityHistoryHref = (id: string) =>
  `${AUDIT_PATH}?range=30d&record=${encodeURIComponent(id)}`;
