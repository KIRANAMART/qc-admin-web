export const APPROVALS_PATH = '/dashboard/catalog/approvals';

/** Takes the number (NP-000214) or the id. `product` is the catalog product to compare with. */
export const requestHref = (id: string, product?: string) =>
  `${APPROVALS_PATH}/${encodeURIComponent(id)}${product ? `?product=${encodeURIComponent(product)}` : ''}`;

export const approveHref = (id: string) => `${requestHref(id)}/approve`;
