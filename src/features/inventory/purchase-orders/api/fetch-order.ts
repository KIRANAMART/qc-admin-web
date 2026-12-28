import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /inventory/purchase-orders/{id}, by id or number (PO-000046). */
export const fetchOrder = async (id: string) =>
  (
    await unwrap(
      browserApi().GET('/inventory/purchase-orders/{purchase_order}', {
        params: { path: { purchase_order: id } }
      })
    )
  ).data;
