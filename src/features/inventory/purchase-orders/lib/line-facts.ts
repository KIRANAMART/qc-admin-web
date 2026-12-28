import type { ProductToOrder, PurchaseOrderLine, StockPackSize } from '../../types';
import { stockName } from '../../shared/lib/text';

/** What the form knows about a product. Never saved: pieces and price are in the form. */
export interface LineFacts {
  name: string;
  packSize: StockPackSize | null;
  /** For this supplier: 0 when it is not registered. */
  gstRate: number;
  mrpPaise: number | null;
  available: number | null;
  suggested: number | null;
  /** Without GST, of one piece: the last one of this supplier, else worked out from the buying cost. */
  lastPaise: number | null;
  /** Another supplier sold it to us last time. */
  elsewhere: string | null;
  /** False = a medicine, and this supplier has no licence for it. */
  sellsIt: boolean;
}

export type FactsById = ReadonlyMap<string, LineFacts>;

export const factsOfProduct = (product: ProductToOrder, supplierId: string): LineFacts => ({
  name: stockName(product.pack_size),
  packSize: product.pack_size,
  gstRate: product.gst_rate,
  mrpPaise: product.mrp_paise,
  available: product.available,
  suggested: product.suggested_pieces,
  lastPaise: product.price_paise,
  elsewhere:
    product.last_bought && product.last_bought.supplier_id !== supplierId
      ? product.last_bought.supplier_name
      : null,
  sellsIt: product.supplier_sells_it
});

/** For a saved line whose product is not active any more, or when its facts can't be loaded. */
export const factsOfLine = (line: PurchaseOrderLine): LineFacts => ({
  name: line.product_name,
  packSize: line.pack_size,
  gstRate: line.gst_rate,
  mrpPaise: null,
  available: null,
  suggested: null,
  lastPaise: line.last_price?.price_paise ?? null,
  elsewhere: null,
  sellsIt: true
});

export const factsById = (products: ProductToOrder[], supplierId: string): FactsById =>
  new Map(products.map((one) => [one.pack_size.id, factsOfProduct(one, supplierId)]));

/** From here on a price is worth a second look (the backend marks the same). */
const UNUSUAL_PERCENT = 10;

/** "17% more than last time"; null when the price is about the same or there is none to compare. */
export function priceChange(paise: number | null, lastPaise: number | null): string | null {
  if (!paise || !lastPaise) return null;
  const percent = Math.round((Math.abs(paise - lastPaise) * 100) / lastPaise);
  return percent < UNUSUAL_PERCENT
    ? null
    : `${percent}% ${paise > lastPaise ? 'more' : 'less'} than last time`;
}
