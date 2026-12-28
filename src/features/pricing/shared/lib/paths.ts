export const PRICES_PATH = '/dashboard/pricing';
export const RULES_PATH = `${PRICES_PATH}/rules`;
export const PRICE_HISTORY_PATH = `${PRICES_PATH}/history`;
export const MRP_REQUESTS_PATH = `${PRICES_PATH}/mrp-requests`;
export const PRICE_FILES_PATH = `${PRICES_PATH}/import`;
export const FEES_PATH = `${PRICES_PATH}/fees`;
export const COUPONS_PATH = `${PRICES_PATH}/coupons`;
export const COUPON_REPORT_PATH = `${COUPONS_PATH}/report`;
/** Under Finance in the menu: finance staff have no rights in Pricing. */
export const COMMISSION_PATH = '/dashboard/finance/commission';
export const NEW_PRICE_FILE_PATH = `${PRICE_FILES_PATH}/new`;

const withQuery = (path: string, query: Record<string, string | null | undefined>) => {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) if (value) search.set(name, value);
  return search.size === 0 ? path : `${path}?${search}`;
};

/** The price list of one store (by code); `set` opens the panel of one pack size. */
export const pricesHref = (query: {
  store?: string | null;
  set?: string | null;
  rule?: string | null;
  status?: string | null;
}) => withQuery(PRICES_PATH, query);

/** Every price one pack size had in one store. */
export const priceHistoryHref = (packSizeId: string, storeCode: string) =>
  withQuery(PRICE_HISTORY_PATH, { item: packSizeId, at: storeCode });

export const newRuleHref = (categoryId?: string | null) =>
  withQuery(RULES_PATH, { rule: 'new', category: categoryId });

/** What the files changed; the history can't show one file alone. */
export const fileChangesHref = withQuery(PRICE_HISTORY_PATH, { source: 'file' });

export const priceFileHref = (id: string) => `${PRICE_FILES_PATH}/${encodeURIComponent(id)}`;

/** Takes the filters of the price list along. */
export const downloadPricesHref = (query: {
  store?: string | null;
  category?: string | null;
  brand?: string | null;
}) => withQuery(PRICE_FILES_PATH, { panel: 'download', ...query });

/** One tab of the fees; `place` is the code of a city or store. */
export const feesHref = (query: { tab?: string | null; place?: string | null }) =>
  withQuery(FEES_PATH, query);

/** Opens the panel with the rate of one vendor, its own or the default. */
export const vendorRateHref = (vendorId: string) => withQuery(COMMISSION_PATH, { rate: vendorId });

export const couponsHref = (query: { status?: string | null } = {}) =>
  withQuery(COUPONS_PATH, query);

export const newCouponHref = (copy?: string) => withQuery(`${COUPONS_PATH}/new`, { copy });

export const couponHref = (id: string) => `${COUPONS_PATH}/${encodeURIComponent(id)}/edit`;

/** The orders behind one coupon. */
export const couponUsesHref = (id: string) => withQuery(COUPON_REPORT_PATH, { coupon: id });
