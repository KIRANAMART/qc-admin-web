export const STOCK_PATH = '/dashboard/inventory';
export const ADJUSTMENTS_PATH = `${STOCK_PATH}/adjustments`;
export const COUNTS_PATH = `${STOCK_PATH}/audits`;
export const LOW_STOCK_PATH = `${STOCK_PATH}/alerts`;
export const LEDGER_PATH = `${STOCK_PATH}/ledger`;
export const SUPPLIERS_PATH = `${STOCK_PATH}/suppliers`;
export const PURCHASE_ORDERS_PATH = `${STOCK_PATH}/purchase-orders`;
export const NEW_PURCHASE_ORDER_PATH = `${PURCHASE_ORDERS_PATH}/new`;
export const INWARD_PATH = `${STOCK_PATH}/inward`;
export const BATCHES_PATH = `${STOCK_PATH}/batches`;

const withQuery = (path: string, query: Record<string, string | null | undefined>) => {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) if (value) search.set(name, value);
  return search.size === 0 ? path : `${path}?${search}`;
};

/** `store` is always the code of a store. */
export const stockHref = (query: { store?: string; reserved?: string; adjust?: string }) =>
  withQuery(STOCK_PATH, query);

/** `id` opens one adjustment: its id or number (AD-000214). */
export const adjustmentsHref = (query: { store?: string; id?: string; status?: string }) =>
  withQuery(ADJUSTMENTS_PATH, query);

export const countsHref = (query: { store?: string; start?: string } = {}) =>
  withQuery(COUNTS_PATH, query);

export const countHref = (number: string) => `${COUNTS_PATH}/${encodeURIComponent(number)}`;

/** Everything that happened to one product in one store. `product` is the id of the stock item. */
export const ledgerHref = (query: { store?: string; product?: string }) =>
  withQuery(LEDGER_PATH, query);

export const orderHref = (id: string) => `/dashboard/orders/${encodeURIComponent(id)}`;

/** The form of a new purchase order with the ids of these pack sizes filled in. */
export const newPurchaseOrderHref = (store: string, packSizeIds: string[]) =>
  withQuery(NEW_PURCHASE_ORDER_PATH, { store, items: packSizeIds.join(',') });

export const orderFromSupplierHref = (supplierId: string) =>
  withQuery(NEW_PURCHASE_ORDER_PATH, { supplier: supplierId });

export const purchaseOrdersHref = (
  query: { store?: string; status?: string; supplier?: string } = {}
) => withQuery(PURCHASE_ORDERS_PATH, query);

/** By number (PO-000046) or id. */
export const purchaseOrderHref = (number: string) =>
  `${PURCHASE_ORDERS_PATH}/${encodeURIComponent(number)}`;
export const editPurchaseOrderHref = (number: string) => `${purchaseOrderHref(number)}/edit`;

export const suppliersHref = (query: { status?: string } = {}) => withQuery(SUPPLIERS_PATH, query);
export const NEW_SUPPLIER_PATH = `${SUPPLIERS_PATH}/new`;
export const supplierHref = (id: string) => `${SUPPLIERS_PATH}/${encodeURIComponent(id)}`;
export const editSupplierHref = (id: string) => `${supplierHref(id)}/edit`;

export const inwardHref = (query: { store?: string; tab?: string } = {}) =>
  withQuery(INWARD_PATH, query);

/** By number (GR-000037) or id; `line` opens the counting panel of one product. */
export const receiptHref = (number: string, query: { line?: string } = {}) =>
  withQuery(`${INWARD_PATH}/${encodeURIComponent(number)}`, query);
export const finishReceiptHref = (number: string) => `${receiptHref(number)}/finish`;

export const batchesHref = (query: { store?: string; status?: string } = {}) =>
  withQuery(BATCHES_PATH, query);
