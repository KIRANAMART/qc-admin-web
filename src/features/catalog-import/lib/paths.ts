import { IMPORT_PATH } from '@/features/products/lib/paths';

export const NEW_IMPORT_PATH = `${IMPORT_PATH}/new`;

/** Takes the number (IM-000031) or the id. */
export const importHref = (id: string) => `${IMPORT_PATH}/${encodeURIComponent(id)}`;
