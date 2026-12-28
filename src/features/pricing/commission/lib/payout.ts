/** Item total of the example, in paise. */
export const EXAMPLE_SALE = 50_000;

/** Only the preview for staff; the statement of a vendor is worked out by the backend. */
export function payout(sale: number, percent: number, gstPercent: number) {
  const commission = Math.round((sale * percent) / 100);
  const gst = Math.round((commission * gstPercent) / 100);
  return { commission, gst, vendorGets: sale - commission - gst };
}
