'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { buyingKeys } from '../../shared/api/buying-keys';

export interface SupplierListParams {
  search: string;
  cityId: string | null;
  /** Null = all. */
  status: 'active' | 'switched_off' | null;
  page: number;
  perPage: number;
}

/** GET /inventory/suppliers: A to Z. Staff of single stores see those of their cities. */
export function useSupplierList(params: SupplierListParams, enabled = true) {
  return useQuery({
    queryKey: buyingKeys.supplierList(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/suppliers', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              city_id: params.cityId ?? undefined,
              status: params.status ?? undefined,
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
