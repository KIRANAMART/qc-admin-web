import { gstOf } from '../../purchase-orders/lib/order-money';
import type { GoodsReceiptLine, PurchaseOrderLine } from '../../types';
import { keptOf } from './line-state';

/**
 * What came, at the prices of the order with GST. A preview: the backend works it out when the
 * delivery is finished. Null when a product can't be found in the order any more.
 */
export function deliveryValue(
  lines: GoodsReceiptLine[],
  ordered: Pick<PurchaseOrderLine, 'pack_size_id' | 'price_paise' | 'gst_rate'>[]
): number | null {
  let sum = 0;
  for (const line of lines) {
    const kept = keptOf(line);
    if (kept === 0) continue;
    const order = ordered.find((one) => one.pack_size_id === line.pack_size?.id);
    if (!order) return null;
    const goods = kept * order.price_paise;
    sum += goods + gstOf(goods, order.gst_rate);
  }
  return sum;
}
