'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { requestKeys } from './keys';

/**
 * GET /catalog/product-requests/{id or number}. Not loaded again behind the person who reviews: when
 * someone else decides meanwhile, the next action answers 409.
 */
export function useProductRequest(id: string) {
  return useQuery({
    queryKey: requestKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/product-requests/{productRequest}', {
            params: { path: { productRequest: id } }
          })
        )
      ).data,
    // The links of the photos work for about an hour.
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { handlesOwnErrors: true }
  });
}
