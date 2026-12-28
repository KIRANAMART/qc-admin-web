'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';
import type { PurchaseOrderTab } from '../../types';

export interface OrderListParams {
  tab: PurchaseOrderTab;
  /** Null = every store of this person. */
  storeId: string | null;
  supplierId: string | null;
  search: string;
  from?: string;
  to?: string;
  page: number;
  perPage: number;
}

/** GET /inventory/purchase-orders: newest first, but late ones and approvals longest waiting first. */
export function useOrderList(params: OrderListParams, enabled = true) {
  return useQuery({
    queryKey: buyingKeys.orderList(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/purchase-orders', {
          params: {
            query: {
              tab: params.tab,
              store_id: params.storeId ?? undefined,
              supplier_id: params.supplierId ?? undefined,
              search: params.search.trim() || undefined,
              from: params.from,
              to: params.to,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    enabled,
    placeholderData: keepPreviousData,
    meta: { handlesOwnErrors: true }
  });
}
