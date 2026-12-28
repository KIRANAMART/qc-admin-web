'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { stockKeys } from '../../shared/api/keys';
import type { AdjustmentReason, AdjustmentStatus } from '../../types';

export interface AdjustmentListParams {
  storeId: string;
  status: AdjustmentStatus | null;
  reason: AdjustmentReason | null;
  search: string;
  from?: string;
  to?: string;
  page: number;
  perPage: number;
}

/** GET /inventory/adjustments: newest first, but the waiting ones oldest first (INV-W1.2). */
export function useAdjustmentList(params: AdjustmentListParams, enabled: boolean) {
  return useQuery({
    queryKey: stockKeys.adjustmentList(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/inventory/adjustments', {
          params: {
            query: {
              store_id: params.storeId,
              status: params.status ?? undefined,
              reason: params.reason ?? undefined,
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
