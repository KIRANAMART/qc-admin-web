'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { MrpRequest } from '../../types';

/** GET /pricing/mrp-requests: vendors that have packs with a higher printed MRP. */
export function useMrpRequestList(status: MrpRequest['status'], page: number) {
  return useQuery({
    queryKey: priceKeys.mrpRequestList(status, page),
    queryFn: async () => {
      const { data, meta } = await unwrap(
        browserApi().GET('/pricing/mrp-requests', {
          params: { query: { status, page, per_page: DEFAULT_PAGE_SIZE } }
        })
      );
      return { data: data as unknown as MrpRequest[], meta };
    },
    placeholderData: keepPreviousData,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
