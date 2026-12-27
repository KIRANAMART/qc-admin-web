export const BRANDS_PATH = '/dashboard/catalog/brands';
export const NEW_BRAND_PATH = `${BRANDS_PATH}/new`;

export const editBrandHref = (id: string) => `${BRANDS_PATH}/${encodeURIComponent(id)}/edit`;

/** The brands list with this one found; for people who may look but not edit. */
export const findBrandHref = (name: string) => `${BRANDS_PATH}?q=${encodeURIComponent(name)}`;
