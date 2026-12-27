export const BRANDS_PATH = '/dashboard/catalog/brands';
export const NEW_BRAND_PATH = `${BRANDS_PATH}/new`;

export const editBrandHref = (id: string) => `${BRANDS_PATH}/${encodeURIComponent(id)}/edit`;
