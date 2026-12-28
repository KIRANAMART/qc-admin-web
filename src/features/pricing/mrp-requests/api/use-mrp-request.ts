'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { MrpRequest } from '../../types';

/** GET /pricing/mrp-requests/{id}, with the photo of the pack. */
export function useMrpRequest(id: string) {
  return useQuery({
    queryKey: priceKeys.mrpRequest(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/pricing/mrp-requests/{mrp_request}', {
            params: { path: { mrp_request: id } }
          })
        )
      ).data as unknown as MrpRequest,
    // A colleague may have decided it, and the link of the photo ends after 5 minutes.
    staleTime: 0,
    refetchOnWindowFocus: false,
    meta: { handlesOwnErrors: true }
  });
}
