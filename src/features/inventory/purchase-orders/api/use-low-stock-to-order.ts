'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { fetchProductsToOrder } from './fetch-products-to-order';

/** Most lines one request may return, and more than one order needs. */
const PER_PAGE = 100;

/**
 * What runs low in one store and fits this supplier: it sold it last time, or nobody did yet. Two
 * steps, because the low stock list doesn't know suppliers.
 */
export const useLowStockToOrder = () =>
  useMutation({
    mutationFn: async ({ storeId, supplierId }: { storeId: string; supplierId: string }) => {
      const { data } = await unwrap(
        browserApi().GET('/inventory/low-stock', {
          params: { query: { store_id: storeId, per_page: PER_PAGE } }
        })
      );
      const ids = data.flatMap(({ suggested_order: pieces, stock_item: { pack_size: size } }) =>
        pieces && size ? [size.id] : []
      );
      if (ids.length === 0) return [];
      const products = await fetchProductsToOrder({ storeId, supplierId, ids });
      return products.filter(
        ({ last_bought: last, supplier_sells_it: sells }) =>
          sells && (last === null || last.supplier_id === supplierId)
      );
    },
    meta: { handlesOwnErrors: true }
  });
