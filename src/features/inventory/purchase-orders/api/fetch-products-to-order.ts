import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ProductsToOrderParams } from './use-products-to-order';

/** GET /inventory/purchase-orders/products: stock, GST and a price to start with, for one supplier. */
export const fetchProductsToOrder = async ({
  storeId,
  supplierId,
  search,
  ids
}: ProductsToOrderParams) =>
  (
    await unwrap(
      browserApi().GET('/inventory/purchase-orders/products', {
        params: {
          query: {
            store_id: storeId,
            supplier_id: supplierId,
            search: search?.trim() || undefined,
            'pack_size_ids[]': ids
          }
        }
      })
    )
  ).data;
